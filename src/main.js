import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createCavemanCharacter, animateCaveman } from './characters.js';
import { SurvivalNetwork } from './network.js';
import { addPrehistoricWorldDetails, populatePrehistoricWorldModels } from './world.js';

const BASE_URL = import.meta.env?.BASE_URL ?? '/Survival-Gaem/';
const $ = s => document.querySelector(s);
const terrainHeight=(x,z)=>Math.sin(x*.025)*1.9+Math.cos(z*.031)*1.6+Math.sin((x+z)*.012)*2.8-1.6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const scene=new THREE.Scene(); scene.background=new THREE.Color('#a9bec6'); scene.fog=new THREE.FogExp2('#a9bec6',.0038);
const camera=new THREE.PerspectiveCamera(67,innerWidth/innerHeight,.1,600);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8)); renderer.setSize(innerWidth,innerHeight); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
$('#game').appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xcce4df,0x514333,2.0));
const sun=new THREE.DirectionalLight(0xffe4b4,3.1); sun.position.set(-65,100,35); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-100;sun.shadow.camera.right=100;sun.shadow.camera.top=100;sun.shadow.camera.bottom=-100;scene.add(sun);
const mats={grass:new THREE.MeshStandardMaterial({color:0x637d43,roughness:1}),leaf:new THREE.MeshStandardMaterial({color:0x244b2d,roughness:1}),leaf2:new THREE.MeshStandardMaterial({color:0x56813a,roughness:1}),bark:new THREE.MeshStandardMaterial({color:0x49372a,roughness:1}),rock:new THREE.MeshStandardMaterial({color:0x77766c,roughness:1}),sand:new THREE.MeshStandardMaterial({color:0x9b8b68,roughness:1}),water:new THREE.MeshStandardMaterial({color:0x4b8c91,roughness:.22,transparent:true,opacity:.82}),wood:new THREE.MeshStandardMaterial({color:0x765035}),fire:new THREE.MeshStandardMaterial({color:0xff8a32,emissive:0xff4b08,emissiveIntensity:2})};
const groundGeo=new THREE.PlaneGeometry(500,500,100,100); groundGeo.rotateX(-Math.PI/2);
const p=groundGeo.attributes.position; for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,terrainHeight(x,z));}
groundGeo.computeVertexNormals();const ground=new THREE.Mesh(groundGeo,mats.grass);ground.receiveShadow=true;scene.add(ground);
function rng(seed){let s=seed;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}}const rand=rng(81);
const riverPoints=[
 new THREE.Vector3(42,0,260),new THREE.Vector3(46,0,170),new THREE.Vector3(31,0,92),
 new THREE.Vector3(47,0,18),new THREE.Vector3(35,0,-72),new THREE.Vector3(51,0,-160),
 new THREE.Vector3(43,0,-260)
];
const riverCurve=new THREE.CatmullRomCurve3(riverPoints);
const riverPositions=[],riverIndices=[],riverSegments=180,riverHalfWidth=6.4;
for(let i=0;i<=riverSegments;i++){
 const t=i/riverSegments,center=riverCurve.getPoint(t),tangent=riverCurve.getTangent(t);
 const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
 const left=center.clone().addScaledVector(side,riverHalfWidth),right=center.clone().addScaledVector(side,-riverHalfWidth);
 left.y=terrainHeight(left.x,left.z)+.13;right.y=terrainHeight(right.x,right.z)+.13;
 riverPositions.push(left.x,left.y,left.z,right.x,right.y,right.z);
 if(i<riverSegments){const a=i*2,b=a+1,c=a+2,d=a+3;riverIndices.push(a,c,b,b,c,d);}
}
const riverGeometry=new THREE.BufferGeometry();
riverGeometry.setAttribute('position',new THREE.Float32BufferAttribute(riverPositions,3));
riverGeometry.setIndex(riverIndices);riverGeometry.computeVertexNormals();
const river=new THREE.Mesh(riverGeometry,new THREE.MeshStandardMaterial({color:0x56a1a0,roughness:.23,metalness:.02,transparent:true,opacity:.91,side:THREE.DoubleSide}));
river.receiveShadow=true;scene.add(river);
const resourceGroup=new THREE.Group();scene.add(resourceGroup);const resources=[];
function resource(type,x,z,y=0){const g=new THREE.Group();g.position.set(x,y===-14?y:terrainHeight(x,z)+y,z);let mesh;if(type==='wood'){mesh=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,2.2,7),mats.bark);mesh.rotation.z=Math.PI/2;mesh.position.y=.3;}else if(type==='stone'){mesh=new THREE.Mesh(new THREE.DodecahedronGeometry(.65,1),mats.rock);mesh.position.y=.5;}else{mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),new THREE.MeshStandardMaterial({color:0x9c3430}));mesh.position.y=.7;}mesh.castShadow=true;g.add(mesh);resourceGroup.add(g);resources.push({type,mesh,g,taken:false});}
for(let i=0;i<42;i++){let a=rand()*6.28,r=9+rand()*110;resource(['wood','stone','berry'][i%3],Math.cos(a)*r,Math.sin(a)*r);}
const caveEntrance={x:-52,z:-42},caveExit={x:-52,y:-14,z:-47};
const caveMouth=new THREE.Group();caveMouth.position.set(caveEntrance.x,terrainHeight(caveEntrance.x,caveEntrance.z),caveEntrance.z);scene.add(caveMouth);
const caveRockMat=new THREE.MeshStandardMaterial({color:0x49483f,roughness:1});
for(const side of [-1,1]){
 const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(3.2,1),caveRockMat);
 rock.position.set(side*3.2,2.1,0);rock.scale.set(1.1,1.35,.9);rock.rotation.z=side*.18;rock.castShadow=true;caveMouth.add(rock);
}
const lintel=new THREE.Mesh(new THREE.DodecahedronGeometry(3.25,1),caveRockMat);
lintel.position.set(0,4.6,0);lintel.scale.set(1.55,.72,.9);lintel.rotation.z=.08;lintel.castShadow=true;caveMouth.add(lintel);
const caveDark=new THREE.Mesh(new THREE.CircleGeometry(2.7,28),new THREE.MeshStandardMaterial({color:0x080b0a,roughness:1}));
caveDark.position.set(0,2.15,.18);caveDark.scale.set(1,1.3,1);caveMouth.add(caveDark);
const caveInterior=new THREE.Group();caveInterior.position.set(-52,-14,-66);scene.add(caveInterior);
const caveShell=new THREE.Mesh(new THREE.SphereGeometry(1,32,24,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x514a3e,roughness:1,side:THREE.BackSide}));
caveShell.scale.set(18,10,22);caveShell.position.y=.1;caveInterior.add(caveShell);
const caveFloor=new THREE.Mesh(new THREE.PlaneGeometry(35,43),new THREE.MeshStandardMaterial({color:0x39362f,roughness:1}));
caveFloor.rotation.x=-Math.PI/2;caveFloor.position.y=.02;caveFloor.receiveShadow=true;caveInterior.add(caveFloor);
for(let i=0;i<15;i++){const boulder=new THREE.Mesh(new THREE.DodecahedronGeometry(.8+rand()*1.2,1),caveRockMat);boulder.position.set((rand()-.5)*29,.45,(rand()-.5)*34);boulder.scale.set(1,.65,1.2);boulder.castShadow=true;caveInterior.add(boulder);}
const caveLamp=new THREE.PointLight(0xffb66b,1.65,25);caveLamp.position.set(-4,3,-2);caveInterior.add(caveLamp);
const crystalMat=new THREE.MeshStandardMaterial({color:0x638b83,emissive:0x173b38,emissiveIntensity:.55,roughness:.45});
for(let i=0;i<5;i++){const crystal=new THREE.Mesh(new THREE.ConeGeometry(.25,.95+rand()*.7,6),crystalMat);crystal.position.set((rand()-.5)*23,.65,(rand()-.5)*28);crystal.rotation.z=(rand()-.5)*.35;crystal.castShadow=true;caveInterior.add(crystal);}
resource('stone',-60,-71,-14);resource('stone',-43,-77,-14);resource('stone',-64,-59,-14);
const camp=new THREE.Group();camp.position.set(4,terrainHeight(4,5),5);scene.add(camp);
const firepit=new THREE.Mesh(new THREE.CircleGeometry(1.25,24),new THREE.MeshStandardMaterial({color:0x29221b}));firepit.rotation.x=-Math.PI/2;firepit.position.y=.08;camp.add(firepit);
for(let i=0;i<9;i++){let a=i/9*Math.PI*2;let log=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,1.5,6),mats.wood);log.rotation.z=Math.PI/2;log.rotation.y=a;log.position.set(Math.cos(a)*.6,.25,Math.sin(a)*.6);camp.add(log);}
const flame=new THREE.Mesh(new THREE.ConeGeometry(.42,1.45,8),mats.fire);flame.position.y=.8;camp.add(flame);const fireLight=new THREE.PointLight(0xff762b,3,16);fireLight.position.y=1.3;camp.add(fireLight);
addPrehistoricWorldDetails(THREE,scene,rand);
new GLTFLoader().load(BASE_URL+'models/environment.glb',g=>populatePrehistoricWorldModels(THREE,scene,g.scene,rand),undefined,error=>console.warn('[Survival Gaem] Environment model kit unavailable.',error));
const player=new THREE.Group();scene.add(player);let human=createCavemanCharacter({seed:7,name:'Player'});player.add(human.root);player.position.set(0,terrainHeight(0,0),0);
let heldTool=null;
let hideArmorModel=null;
function equipHideArmor(){
 if(hideArmorModel)player.remove(hideArmorModel);
 const armor=new THREE.Group();armor.name='Layered hide shoulder armor';
 const fur=new THREE.MeshStandardMaterial({color:0x4c3829,roughness:1});
 const lightHide=new THREE.MeshStandardMaterial({color:0x786045,roughness:1});
 const plate=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),fur);
 plate.scale.set(.66,.24,.39);plate.position.set(0,1.98,0);plate.castShadow=true;armor.add(plate);
 for(const side of [-1,1]){
   const shoulder=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),lightHide);
   shoulder.scale.set(.25,.2,.31);shoulder.position.set(side*.48,2.02,0);shoulder.castShadow=true;armor.add(shoulder);
   const strap=new THREE.Mesh(new THREE.BoxGeometry(.12,.44,.07),lightHide);
   strap.position.set(side*.19,1.7,-.29);strap.rotation.z=side*.2;armor.add(strap);
 }
 player.add(armor);hideArmorModel=armor;
}
function equipTool(type){
 if(heldTool){player.remove(heldTool);heldTool=null;}
 if(!type)return;
 const grip=new THREE.Group();grip.name='Held '+type;
 const handle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,type==='spear'?1.65:.72,8),mats.wood);
 handle.position.y=type==='spear'?.18:-.05;handle.castShadow=true;grip.add(handle);
 if(type==='axe'){
   const blade=new THREE.Mesh(new THREE.DodecahedronGeometry(.19,1),new THREE.MeshStandardMaterial({color:0x8a9189,roughness:.8}));
   blade.scale.set(1.05,.76,.48);blade.position.set(.12,.27,0);blade.castShadow=true;grip.add(blade);
   grip.position.set(.55,1.1,-.12);grip.rotation.z=-.2;
 }else{
   const tip=new THREE.Mesh(new THREE.ConeGeometry(.09,.28,6),new THREE.MeshStandardMaterial({color:0xb0b5a7,roughness:.7}));
   tip.position.y=1.05;tip.castShadow=true;grip.add(tip);
   grip.position.set(.5,.8,-.2);grip.rotation.x=-Math.PI/2;
 }
 player.add(grip);heldTool=grip;
}

let playerMixer=null,playerActions={},currentPlayerAction=null;
function setPlayerMotion(name){if(!playerMixer)return;const next=playerActions[name]||playerActions.Idle||Object.values(playerActions)[0];if(!next||next===currentPlayerAction)return;if(currentPlayerAction)currentPlayerAction.fadeOut(.18);next.reset().fadeIn(.18).play();currentPlayerAction=next;}
new GLTFLoader().load(BASE_URL+'models/survivor.glb',g=>{player.remove(human.root);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});human={root:g.scene,joints:null};player.add(g.scene);if(g.animations?.length){playerMixer=new THREE.AnimationMixer(g.scene);for(const clip of g.animations){const key=clip.name.toLowerCase();const name=key.includes('run')?'Run':key.includes('walk')?'Walk':'Idle';playerActions[name]=playerMixer.clipAction(clip);}setPlayerMotion('Idle');}},undefined,()=>{});
const animals=[];function makeAnimal(x,z,kind='boar'){const g=new THREE.Group();const fur=new THREE.MeshStandardMaterial({color:kind==='boar'?0x554035:0x8d806d,roughness:1});function blob(pos,sc){let m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),fur);m.position.set(...pos);m.scale.set(...sc);m.castShadow=true;g.add(m);}blob([0,.95,0],[.75,.5,.42]);blob([.63,1.08,.02],[.34,.35,.32]);for(let s of [-1,1])for(let z0 of [-.25,.25])blob([s*.42,.38,z0],[.14,.4,.15]);if(kind==='boar'){let tusk=new THREE.Mesh(new THREE.ConeGeometry(.1,.36,7),new THREE.MeshStandardMaterial({color:0xe4d7b7}));tusk.position.set(.85,.95,.2);tusk.rotation.z=-.6;g.add(tusk);}g.position.set(x,terrainHeight(x,z),z);scene.add(g);animals.push({g,x,z,originalX:x,originalZ:z,phase:rand()*6,kind,hp:kind==='boar'?55:35,attackCooldown:0,tamed:false});}
for(let i=0;i<9;i++){let a=rand()*6.28,r=24+rand()*95;makeAnimal(Math.cos(a)*r,Math.sin(a)*r,i%3?'boar':'deer');}let boarTemplate=null;new GLTFLoader().load(BASE_URL+'models/boar.glb',g=>{boarTemplate=g.scene;for(const animal of animals.filter(a=>a.kind==='boar')){animal.g.clear();const model=boarTemplate.clone(true);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});animal.g.add(model);animal.model=model;}},undefined,()=>{});let deerTemplate=null;new GLTFLoader().load(BASE_URL+'models/deer.glb',g=>{deerTemplate=g.scene;for(const animal of animals.filter(a=>a.kind==='deer')){animal.g.clear();const model=deerTemplate.clone(true);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});animal.g.add(model);animal.model=model;}},undefined,()=>{});
let state={health:100,hunger:100,thirst:100,stamina:100,wood:0,stone:0,berries:2,meat:0,hide:0,tools:{},storage:{wood:0,stone:0,berries:0,meat:0,hide:0},structures:[],tamedAnimals:[],caveVisited:false,day:1,clock:8,inventory:[],selected:0,mode:'survival',kills:0};try{const saved=JSON.parse(localStorage.getItem('survival-gaem-save')||'null');if(saved&&typeof saved==='object')state={...state,...saved,tools:{...state.tools,...(saved.tools||{})},storage:{...state.storage,...(saved.storage||{})},structures:Array.isArray(saved.structures)?saved.structures:[],tamedAnimals:Array.isArray(saved.tamedAnimals)?saved.tamedAnimals:[],caveVisited:!!saved.caveVisited};}catch{}if(state.tools.hideArmor)equipHideArmor();if(state.tools.spear)equipTool('spear');else if(state.tools.axe)equipTool('axe');for(const a of animals)if(a.kind==='deer')a.tamed=state.tamedAnimals.some(t=>Math.abs(t.x-a.originalX)<.5&&Math.abs(t.z-a.originalZ)<.5);let keys={};let yaw=0,pitch=-.2,velocity=new THREE.Vector3(),locked=false,menuOpen=false;
const ui=document.createElement('div');ui.className='hud';ui.innerHTML=`
<div class="top"><div class="brand"><span class="brand-mark">S</span><div><b>SURVIVAL GAEM</b><small>THE FIRST AGE</small></div></div><div class="day">DAY <b id="day">01</b><span id="time">08:00</span></div><div class="weather-status" id="weather-status">CLEAR</div><div class="online-chip" id="online-chip" data-state="unconfigured"><i class="online-dot"></i><span id="online-status">SERVER NOT SET</span><b id="online-count">1 / 24</b></div><button id="pause" class="icon-btn">Ⅱ</button></div>
<div class="vitals"><div class="vital"><span>♥</span><div><label>HEALTH</label><i><em id="healthbar"></em></i></div><b id="healthnum">100</b></div><div class="vital"><span>⌁</span><div><label>HUNGER</label><i><em id="hungerbar"></em></i></div><b id="hungernum">100</b></div><div class="vital"><span>◉</span><div><label>THIRST</label><i><em id="thirstbar"></em></i></div><b id="thirstnum">100</b></div><div class="vital"><span>ϟ</span><div><label>STAMINA</label><i><em id="staminabar"></em></i></div><b id="staminanum">100</b></div></div>
<div class="bottom-left"><div class="objective"><small>SURVIVE TOGETHER</small><b id="objective">Gather wood and stone</b><span id="hint">Find resources scattered through the valley.</span></div><div class="hotbar" id="hotbar"><div class="slot active"><small>1</small>🪓<label>STONE AXE</label></div><div class="slot"><small>2</small>🪨<label>STONE</label></div><div class="slot"><small>3</small>🫐<label>BERRIES</label></div><div class="slot"><small>4</small>🪵<label>WOOD</label></div><div class="slot"><small>5</small>✦<label>HAND</label></div></div></div>
<div class="right-panel"><div class="panel-title">BACKPACK <span id="weight">0 / 40</span></div><div class="inventory-grid" id="inventory"></div><div class="panel-title">FIELD NOTES</div><p id="fieldnotes">Gather materials, craft tools, build shelter, and survive the wild.</p><button class="action" id="craft">CRAFTING <kbd>C</kbd></button><button class="action" id="build">BUILD CAMP <kbd>B</kbd></button><button class="action" id="eat">EAT FOOD <kbd>F</kbd></button><button class="action" id="drink">DRINK WATER <kbd>R</kbd></button></div>
<div class="center-reticle"><span></span></div><div class="prompt" id="prompt">CLICK TO ENTER THE WILDERNESS</div><div class="toast" id="toast"></div>
<div class="modal hidden" id="modal"><div class="modal-card"><button class="close" id="close">×</button><div class="eyebrow">SURVIVOR'S KNOWLEDGE</div><h2 id="modal-title">Crafting</h2><p id="modal-desc">Use gathered materials to make useful things.</p><div id="modal-options"></div></div></div>
<div class="crosshair-note">WASD MOVE <span>·</span> SHIFT SPRINT <span>·</span> P VIEW <span>·</span> E INTERACT <span>·</span> G STORAGE <span>·</span> R WATER <span>·</span> CLICK ATTACK</div>`;
$('#game').appendChild(ui);
const toast=$('#toast');let toastTimer;function notify(t){toast.textContent=t;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2200);}

const localPlayerName = (localStorage.getItem('survival-player-name') || 'Wanderer').slice(0,20);
function makeNameTag(label){
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=80;
 const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(18,25,19,.78)';
 ctx.beginPath();ctx.roundRect(8,8,304,64,12);ctx.fill();
 ctx.strokeStyle='rgba(213,190,139,.8)';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='#f2e7ce';ctx.font='600 30px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(String(label||'Wanderer').slice(0,20),160,41);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
 sprite.scale.set(1.7,.43,1);sprite.position.y=2.92;return sprite;
}
player.add(makeNameTag(localPlayerName));
const remotePlayers=new Map();
const remoteCloth=[0x66513b,0x75503c,0x4b5840,0x846743,0x544b3c,0x79544a];
const remoteHair=['shaggy','braids','crop','topknot','long'];
function updateOnlineCount(){
 const counter=$('#online-count');if(counter)counter.textContent=(remotePlayers.size+1)+' / 24';
}
function upsertRemotePlayer(data){
 if(!data?.id||data.id===network?.id)return;
 let remote=remotePlayers.get(data.id);
 if(!remote){
  const seed=Array.from(String(data.id)).reduce((a,c)=>(a*31+c.charCodeAt(0))|0,17);
  const variant=Math.abs(seed);
  const rig=createCavemanCharacter({seed,name:data.name||'Wanderer',cloth:remoteCloth[variant%remoteCloth.length],hairStyle:remoteHair[variant%remoteHair.length],outfit:variant%5,accessory:variant%3,beard:variant%2===0});
  rig.root.add(makeNameTag(data.name||'Wanderer'));
  scene.add(rig.root);
  remote={id:data.id,rig,root:rig.root,target:new THREE.Vector3(),targetYaw:0,moving:false,running:false};
  remotePlayers.set(data.id,remote);
 }
 remote.name=data.name||remote.name||'Wanderer';
 remote.target.set(Number(data.x)||0,Number(data.y)||0,Number(data.z)||0);
 remote.targetYaw=Number(data.yaw)||0;
 remote.moving=!!data.moving;
 remote.running=!!data.running;
 updateOnlineCount();
}
function clearRemotePlayers(){
 for(const remote of remotePlayers.values())scene.remove(remote.root);
 remotePlayers.clear();updateOnlineCount();
}
function setOnlineStatus(status){
 const chip=$('#online-chip');const label=$('#online-status');
 if(!chip||!label)return;
 chip.dataset.state=status;
 const labels={unconfigured:'SERVER NOT SET',connecting:'CONNECTING',online:'ONLINE',offline:'SERVER OFFLINE',full:'ROOM FULL'};
 label.textContent=labels[status]||String(status).toUpperCase();
}
const gameServerUrl=window.SURVIVAL_GAEM_SERVER_URL||import.meta.env.VITE_GAME_SERVER_URL||'';
const network=new SurvivalNetwork({
 url:gameServerUrl,
 name:localPlayerName,
 room:'valley',
 onStatus:setOnlineStatus,
 onPlayers:list=>{clearRemotePlayers();for(const remote of list)upsertRemotePlayer(remote);},
 onPlayerJoined:remote=>{upsertRemotePlayer(remote);notify((remote.name||'A player')+' joined the valley.');},
 onPlayerState:upsertRemotePlayer,
 onPlayerLeft:id=>{const remote=remotePlayers.get(id);if(remote){scene.remove(remote.root);remotePlayers.delete(id);updateOnlineCount();}}
});
network.connect();
updateOnlineCount();


const rainDrops=Array.from({length:190},()=>({x:(Math.random()-.5)*34,z:(Math.random()-.5)*34,y:Math.random()*18+1,speed:14+Math.random()*9}));
const rainPositions=new Float32Array(rainDrops.length*6),rainGeometry=new THREE.BufferGeometry();
rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
const rainMaterial=new THREE.LineBasicMaterial({color:0xb4ccd5,transparent:true,opacity:.42,depthWrite:false});
const rainLines=new THREE.LineSegments(rainGeometry,rainMaterial);rainLines.frustumCulled=false;rainLines.visible=false;scene.add(rainLines);
let weather={raining:false,next:115,remaining:0};
function updateWeather(dt){
 if(!weather.raining){weather.next-=dt;if(weather.next<=0){weather.raining=true;weather.remaining=42;notify('Heavy clouds roll over the valley.');}}
 if(weather.raining){
   weather.remaining-=dt;
   for(let i=0;i<rainDrops.length;i++){
     const d=rainDrops[i];d.y-=d.speed*dt;
     if(d.y<-.5){d.y=8+Math.random()*12;d.x=(Math.random()-.5)*34;d.z=(Math.random()-.5)*34;}
     const k=i*6,x=player.position.x+d.x,y=player.position.y+d.y,z=player.position.z+d.z;
     rainPositions[k]=x;rainPositions[k+1]=y;rainPositions[k+2]=z;
     rainPositions[k+3]=x-.08;rainPositions[k+4]=y-.62;rainPositions[k+5]=z-.04;
   }
   rainGeometry.attributes.position.needsUpdate=true;
   if(weather.remaining<=0){weather.raining=false;weather.next=130+Math.random()*100;notify('The rain has passed through the valley.');}
 }
 rainLines.visible=weather.raining&&player.position.y>-5;
 const status=$('#weather-status');if(status)status.textContent=weather.raining?'RAIN':'CLEAR';
}


const placedStructures=[];
const storageKeys=['wood','stone','berries','meat','hide'];
function makeStructureBox(parent,name,size,pos,mat,rot=0){
 const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.name=name;m.position.set(...pos);m.rotation.z=rot;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function makeStructurePole(parent,name,a,b,r,mat){
 const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
 const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.82,r,delta.length(),8),mat);
 m.name=name;m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function renderGarden(plot){
 plot.plants.clear();
 const mature=state.day>=plot.readyDay;
 for(let i=0;i<6;i++){
   const x=-.78+(i%3)*.78,z=-.55+Math.floor(i/3)*.83;
   makeStructurePole(plot.plants,'Berry stem',[x, .12,z],[x,.63,z],.035,new THREE.MeshStandardMaterial({color:0x53683a,roughness:1}));
   for(const side of [-1,1]){
     const leaf=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),new THREE.MeshStandardMaterial({color:0x526f3b,roughness:1}));
     leaf.position.set(x+side*.15,.42,z-.04);leaf.scale.set(1,.35,.62);leaf.rotation.z=side*.45;plot.plants.add(leaf);
   }
   if(mature)for(let b=0;b<4;b++){
     const berry=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),new THREE.MeshStandardMaterial({color:b%2?0x913c39:0x743036,roughness:.7}));
     berry.position.set(x+Math.cos(b*1.57)*.18,.6+(b%2)*.12,z+Math.sin(b*1.57)*.15);plot.plants.add(berry);
   }
 }
 plot.lastVisualDay=state.day;
}
function buildStructure(type,x,z,save=true,readyDay=null){
 const group=new THREE.Group();group.name='Built '+type;group.position.set(x,0,z);
 const rope=new THREE.MeshStandardMaterial({color:0x453327,roughness:1});
 const hideMat=new THREE.MeshStandardMaterial({color:type==='shelter'?0x5c4934:0x6a5236,roughness:1});
 if(type==='shelter'){
   for(const side of [-1,1]){
     makeStructurePole(group,'Shelter front post',[side*1.45,0,.95],[side*1.45,2.05,.95],.105,mats.wood);
     makeStructurePole(group,'Shelter rear post',[side*1.45,0,-1.25],[side*1.45,1.35,-1.25],.095,mats.wood);
     makeStructurePole(group,'Roof rafter',[side*1.45,2.02,.95],[side*1.45,1.37,-1.25],.075,mats.bark);
   }
   makeStructurePole(group,'Front crossbar',[-1.55,2.03,.95],[1.55,2.03,.95],.085,mats.wood);
   makeStructurePole(group,'Rear crossbar',[-1.55,1.35,-1.25],[1.55,1.35,-1.25],.075,mats.wood);
   const roof=makeStructureBox(group,'Layered hide roof',[3.25,.13,2.55],[0,1.8,-.12],hideMat);
   roof.rotation.x=.29;
   for(let i=0;i<5;i++){
     const strip=makeStructureBox(group,'Roof stitched hide panel',[.61,.045,2.48],[-1.22+i*.61,1.88,-.12],i%2?hideMat:rope);
     strip.rotation.x=.29;
   }
   makeStructureBox(group,'Sleeping reed mat',[1.55,.09,1.35],[0,.08,-.18],new THREE.MeshStandardMaterial({color:0x89754e,roughness:1}));
   for(let i=0;i<4;i++)makeStructurePole(group,'Mat binding',[-.7+i*.46,.14,-.82],[-.7+i*.46,.14,.47],.018,rope);
 }else if(type==='rack'){
   for(const side of [-1,1]){
     makeStructurePole(group,'Rack upright',[side*.82,0,0],[side*.82,2.1,0],.075,mats.wood);
     makeStructurePole(group,'Rack foot',[side*1.05,.08,.0],[side*.82,.08,.5],.07,mats.bark);
     makeStructurePole(group,'Rack side brace',[side*.82,.15,.48],[side*.82,1.85,0],.045,mats.bark);
   }
   for(const y of [.55,1.15,1.78]){
     makeStructurePole(group,'Storage shelf pole',[-.88,y,0],[.88,y,0],.055,mats.wood);
     makeStructureBox(group,'Rack shelf',[1.72,.09,.56],[0,y-.11,.22],mats.bark);
   }
   for(let i=0;i<3;i++){
     const hideRoll=makeStructureBox(group,'Stored hide bundle',[.42,.2,.25],[-.52+i*.52,1.36,.18],hideMat);
     hideRoll.rotation.z=(i-1)*.08;
   }
   makeStructurePole(group,'Rack top beam',[-.92,2.08,0],[.92,2.08,0],.06,mats.wood);
   makeStructureBox(group,'Rack hanging strap',[.08,.52,.045],[.56,1.54,-.1],rope);
 }else if(type==='garden'){
   const soil=new THREE.MeshStandardMaterial({color:0x4b3525,roughness:1});
   makeStructureBox(group,'Berry garden soil bed',[2.8,.2,2.35],[0,.12,0],soil);
   for(let row=0;row<2;row++)for(let i=0;i<3;i++){
     const mound=new THREE.Mesh(new THREE.SphereGeometry(.48,12,8),soil);
     mound.scale.set(1.15,.25,.65);mound.position.set(-.76+i*.76,.25,-.55+row*.95);mound.castShadow=true;group.add(mound);
   }
   const plants=new THREE.Group();plants.name='Growing wild berries';group.add(plants);
   const plot={type,group,x,z,readyDay:Number.isFinite(readyDay)?readyDay:state.day+1,plants};
   scene.add(group);placedStructures.push(plot);renderGarden(plot);
   if(save)state.structures.push({type,x,z,readyDay:plot.readyDay});
   return group;
 }else if(type==='fire'){
   const base=new THREE.Mesh(new THREE.CircleGeometry(1.05,20),new THREE.MeshStandardMaterial({color:0x29221b,roughness:1}));
   base.rotation.x=-Math.PI/2;base.position.y=.06;base.receiveShadow=true;group.add(base);
   for(let i=0;i<11;i++){
     const a=i/11*Math.PI*2;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.23,1),mats.rock);
     rock.position.set(Math.cos(a)*.84,.2,Math.sin(a)*.84);rock.scale.set(1,.72,.9);rock.castShadow=true;group.add(rock);
   }
   for(let i=0;i<3;i++){
     const log=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,1.35,7),mats.wood);
     log.rotation.z=Math.PI/2;log.rotation.y=i*Math.PI/3;log.position.set(0,.27,(i-1)*.18);log.castShadow=true;group.add(log);
   }
   const flameMesh=new THREE.Mesh(new THREE.ConeGeometry(.37,1.1,9),mats.fire);flameMesh.position.y=.85;group.add(flameMesh);
   const light=new THREE.PointLight(0xff762b,2.2,13);light.position.y=1.15;group.add(light);
   placedStructures.push({type,group,x,z,flame:flameMesh,light});
   scene.add(group);
   if(save)state.structures.push({type,x,z});
   return group;
 }
 scene.add(group);placedStructures.push({type,group,x,z});
 if(save)state.structures.push({type,x,z});
 return group;
}
for(const built of state.structures)if(built&&['shelter','rack','fire','garden'].includes(built.type)&&Number.isFinite(built.x)&&Number.isFinite(built.z))buildStructure(built.type,built.x,built.z,false,built.readyDay);
function nearbyRack(){return placedStructures.find(s=>s.type==='rack'&&s.group.position.distanceTo(player.position)<4.5);}
function nearbyGarden(){return placedStructures.find(s=>s.type==='garden'&&s.group.position.distanceTo(player.position)<4.5);}
function enterCave(){player.position.set(-52,-14,-47);state.caveVisited=true;notify('You entered the old stone cave. Search its walls for flint.');saveGame();}
function exitCave(){player.position.set(caveEntrance.x,0,caveEntrance.z+5);notify('You climbed back into the valley.');saveGame();}
function interactCave(){const inside=player.position.y < -5;const d=Math.hypot(player.position.x-(inside?caveExit.x:caveEntrance.x),player.position.z-(inside?caveExit.z:caveEntrance.z));if(d>5)return false;if(inside)exitCave();else enterCave();return true;}
function harvestGarden(){
 const plot=nearbyGarden();if(!plot)return false;
 if(state.day<plot.readyDay){notify('The berry plants are still growing. Come back after the next dawn.');return true;}
 state.berries+=5;plot.readyDay=state.day+1;renderGarden(plot);notify('Harvested five handfuls of wild berries. New fruit will grow by tomorrow.');updateUI();saveGame();return true;
}
function depositMaterials(){
 const rack=nearbyRack();if(!rack){notify('Build a storage rack first.');return;}
 let moved=0;for(const key of storageKeys){const amount=state[key]||0;state.storage[key]=(state.storage[key]||0)+amount;state[key]=0;moved+=amount;}
 if(moved===0)notify('Your backpack is already empty of materials.');else notify('Stored '+moved+' items in the camp rack.');
 updateUI();saveGame();
}
function withdrawMaterials(){
 const rack=nearbyRack();if(!rack){notify('Stand beside your storage rack to take items.');return;}
 let room=Math.max(0,40-storageKeys.reduce((sum,key)=>sum+(state[key]||0),0)),moved=0;
 for(const key of storageKeys){const amount=Math.min(room,state.storage[key]||0);state[key]=(state[key]||0)+amount;state.storage[key]=(state.storage[key]||0)-amount;room-=amount;moved+=amount;if(room<=0)break;}
 if(moved===0)notify('The rack is empty or your backpack is full.');else notify('Took '+moved+' items from storage.');
 updateUI();saveGame();
}
function saveGame(){
 try{localStorage.setItem('survival-gaem-save',JSON.stringify({...state,position:{x:player.position.x,y:player.position.y,z:player.position.z}}));}catch{}
}

function updateUI(){for(let k of ['health','hunger','thirst','stamina']){$('#'+k+'bar').style.width=state[k]+'%';$('#'+k+'num').textContent=Math.round(state[k]);}$('#day').textContent=String(state.day).padStart(2,'0');let h=Math.floor(state.clock),m=Math.floor((state.clock-h)*60);$('#time').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');$('#inventory').innerHTML=[['🪵','Wood',state.wood],['🪨','Stone',state.stone],['🫐','Berries',state.berries],['🥩','Meat',state.meat||0],['🦴','Hide',state.hide||0]].map(v=>'<div class="inv-item"><span>'+v[0]+'</span><b>'+v[1]+'</b><strong>'+v[2]+'</strong></div>').join('');$('#weight').textContent=(state.wood+state.stone+state.berries+(state.meat||0)+(state.hide||0))+' / 40';$('#fieldnotes').textContent=nearbyRack()?'Camp storage: E deposits all materials · G takes items.':'Build a storage rack to keep materials at camp. Press E nearby to store, G to withdraw.';}
function openModal(type){menuOpen=true;document.exitPointerLock?.();$('#modal').classList.remove('hidden');$('#modal-title').textContent=type==='craft'?'Crafting':type==='build'?'Build a shelter':'Survival paused';$('#modal-desc').textContent=type==='build'?'Choose a structure to place near your camp.':'Turn gathered materials into the tools that keep you alive.';let options=type==='craft'?[['Stone axe','3 wood · 2 stone','axe'],['Flint-tipped spear','2 wood · 1 stone','spear'],['Hide shoulder armor','2 wood · 4 hide','hideArmor'],['Campfire','5 wood · 3 stone','fire']]:type==='build'?[['Lean-to shelter','8 wood · 4 stone','shelter'],['Storage rack','5 wood · 2 stone','rack'],['Wild berry garden','5 wood · 2 stone · 3 berries','garden']]:[['Resume','Return to the valley','resume'],['Save game','Save locally in this browser','save']];$('#modal-options').innerHTML=options.map(o=>'<button class="recipe" data-id="'+o[2]+'"><b>'+o[0]+'</b><small>'+o[1]+'</small><span>MAKE →</span></button>').join('');$('#modal-options').querySelectorAll('button').forEach(b=>b.onclick=()=>craft(b.dataset.id));}
function craft(id){let costs={axe:[3,2],spear:[2,1],hideArmor:[2,0],fire:[5,3],shelter:[8,4],rack:[5,2],garden:[5,2]};if(id==='resume'){closeModal();return;}if(id==='save'){saveGame();notify('Your journey has been saved.');closeModal();return;}if(player.position.y<-5&&!['axe','spear','hideArmor'].includes(id)){notify('There is no room to build inside the cave.');return;}let c=costs[id];if(!c)return;if(state.wood<c[0]||state.stone<c[1]||(id==='garden'&&state.berries<3)||(id==='hideArmor'&&state.hide<4)){notify(id==='garden'&&state.berries<3?'Bring three berries to plant a garden.':id==='hideArmor'&&state.hide<4?'You need four hides to make shoulder armor.':'Not enough materials yet.');return;}if(id==='hideArmor'&&state.tools.hideArmor){notify('You are already wearing hide shoulder armor.');return;}if((id==='rack'||id==='shelter'||id==='fire'||id==='garden')&&state.structures.filter(s=>s.type===id).length>=3){notify('You have built enough of those at this camp.');return;}state.wood-=c[0];state.stone-=c[1];if(id==='garden')state.berries-=3;if(id==='hideArmor'){state.hide-=4;state.tools.hideArmor=true;equipHideArmor();notify('Hide shoulder armor equipped. Boar attacks hurt less.');}else if(id==='axe'||id==='spear'){state.tools[id]=true;equipTool(id);notify(id==='axe'?'Stone axe crafted and equipped.':'Flint-tipped spear crafted and equipped.');}else{const x=player.position.x-Math.sin(yaw)*5,z=player.position.z-Math.cos(yaw)*5;buildStructure(id,x,z,true);notify(id==='shelter'?'A hide lean-to has been built.':id==='rack'?'A storage rack is ready beside camp.':id==='garden'?'A wild berry plot has been planted. Harvest after dawn.':'A new campfire is burning.');}updateUI();saveGame();closeModal();}
function closeModal(){menuOpen=false;$('#modal').classList.add('hidden');}
$('#close').onclick=closeModal;$('#craft').onclick=()=>openModal('craft');$('#build').onclick=()=>openModal('build');$('#pause').onclick=()=>openModal('pause');function eatFood(){if(state.meat>0){state.meat--;state.hunger=clamp(state.hunger+38,0,100);notify('You ate raw meat.');}else if(state.berries>0){state.berries--;state.hunger=clamp(state.hunger+24,0,100);notify('You ate wild berries.');}else notify('No food in your backpack.');updateUI();}$('#eat').onclick=eatFood;function drinkWater(){if(Math.abs(player.position.x-42)<13){state.thirst=clamp(state.thirst+58,0,100);notify('You drank fresh river water.');updateUI();}else notify('Find the river to drink.');}$('#drink').onclick=drinkWater;
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});
renderer.domElement.addEventListener('click',()=>{if(!menuOpen&&!locked)renderer.domElement.requestPointerLock();else if(locked)attack();});
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===renderer.domElement;$('#prompt').textContent=locked?'':'CLICK TO ENTER THE WILDERNESS';});
document.addEventListener('mousemove',e=>{if(!locked||menuOpen)return;yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0018,-1.05,.65);});
function nearestResource(){let best=null,d=4.2;for(let r of resources){if(r.taken)continue;let n=r.g.position.distanceTo(player.position);if(n<d){best=r;d=n;}}return best;}
function gather(){if(interactCave())return;if(nearbyRack()){depositMaterials();return;}if(harvestGarden())return;const tameable=animals.find(a=>a.kind==='deer'&&!a.tamed&&a.g.position.distanceTo(player.position)<5);if(tameable){if(state.berries<2){notify('Bring two berries to earn this deer\'s trust.');return;}state.berries-=2;tameable.tamed=true;state.tamedAnimals.push({x:tameable.originalX,z:tameable.originalZ});notify('The deer trusts you now and will follow you.');updateUI();saveGame();return;}let r=nearestResource();if(r){r.taken=true;r.g.visible=false;state[r.type==='wood'?'wood':r.type==='stone'?'stone':'berries']++;notify('Collected '+r.type+'.');updateUI();}else notify('Move closer to a resource.');}
function attack(){let target=animals.find(a=>a.g.position.distanceTo(player.position)<4.5);if(target){const damage=state.tools.spear?48:state.tools.axe?34:20;target.hp-=damage;target.g.rotation.y+=.3;if(target.hp<=0){scene.remove(target.g);animals.splice(animals.indexOf(target),1);state.kills++;state.meat=(state.meat||0)+2;state.hide=(state.hide||0)+1;notify('Hunt successful. 2 raw meat and 1 hide collected.');updateUI();}else notify('You struck the animal.');}else notify('Nothing close enough to hit.');}
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE')gather();if(e.code==='KeyC')openModal('craft');if(e.code==='KeyB')openModal('build');if(e.code==='KeyF')$('#eat').click();if(e.code==='KeyR')drinkWater();if(e.code==='KeyG')withdrawMaterials();if(e.code==='KeyP'&&!menuOpen){if(locked)document.exitPointerLock();else renderer.domElement.requestPointerLock();}if(e.code==='Escape'&&menuOpen)closeModal();if(e.code==='Tab'){e.preventDefault();$('.right-panel').classList.toggle('panel-open');}});document.addEventListener('keyup',e=>keys[e.code]=false);
let last=performance.now(),elapsed=0,autosave=0;function animate(now){requestAnimationFrame(animate);let dt=Math.min((now-last)/1000,.04);last=now;elapsed+=dt;state.clock+=dt*.035;if(state.clock>=24){state.clock-=24;state.day++;}state.hunger=clamp(state.hunger-dt*.055,0,100);state.thirst=clamp(state.thirst-dt*.075,0,100);if(state.hunger<=0||state.thirst<=0)state.health=clamp(state.health-dt*.45,0,100);
updateWeather(dt);const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),move=new THREE.Vector3();if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);const movingNow=move.lengthSq()>.01;let sprint=keys.ShiftLeft&&state.stamina>1&&movingNow;if(move.lengthSq())move.normalize();let speed=sprint?10:6.2;player.position.addScaledVector(move,speed*dt);player.position.x=clamp(player.position.x,-235,235);player.position.z=clamp(player.position.z,-235,235);if(player.position.y>=-5)player.position.y=terrainHeight(player.position.x,player.position.z);if(move.lengthSq()>.01){player.rotation.y=Math.atan2(-move.x,-move.z);state.stamina=clamp(state.stamina-dt*18,0,100);}else state.stamina=clamp(state.stamina+dt*12,0,100);
if(playerMixer){setPlayerMotion(!movingNow?'Idle':sprint?'Run':'Walk');playerMixer.update(dt);}else animateCaveman(human,elapsed,move.length()*speed,sprint);network.sendState({x:player.position.x,y:player.position.y,z:player.position.z,yaw:player.rotation.y,moving:movingNow,running:sprint});for(const remote of remotePlayers.values()){remote.root.position.lerp(remote.target,Math.min(1,dt*11));const turn=Math.atan2(Math.sin(remote.targetYaw-remote.root.rotation.y),Math.cos(remote.targetYaw-remote.root.rotation.y));remote.root.rotation.y+=turn*Math.min(1,dt*12);animateCaveman(remote.rig,elapsed,remote.moving?(remote.running?9.5:6.2):0,remote.running);}let targetCam=new THREE.Vector3(player.position.x+Math.sin(yaw)*8,player.position.y+5.2,player.position.z+Math.cos(yaw)*8);camera.position.lerp(targetCam,.13);camera.lookAt(player.position.x,player.position.y+1.55,player.position.z);if(locked){camera.position.x=player.position.x+Math.sin(yaw)*.15;camera.position.z=player.position.z+Math.cos(yaw)*.15;camera.position.y=player.position.y+2.65;camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;}
animals.forEach(a=>{
 a.phase+=dt*.8;a.attackCooldown=Math.max(0,a.attackCooldown-dt);
 const dx=player.position.x-a.g.position.x,dz=player.position.z-a.g.position.z,dist=Math.hypot(dx,dz);
 if(a.tamed&&player.position.y>=-5){
   const tx=player.position.x+Math.sin(yaw)*2.7,tz=player.position.z+Math.cos(yaw)*2.7,fx=tx-a.g.position.x,fz=tz-a.g.position.z,fd=Math.hypot(fx,fz);
   if(fd>2.2){a.g.position.x+=fx/(fd||1)*2.6*dt;a.g.position.z+=fz/(fd||1)*2.6*dt;a.x=a.g.position.x;a.z=a.g.position.z;}
   a.g.rotation.y=-Math.atan2(fz,fx);
 }else if(a.kind==='boar'&&dist<15){
   if(dist>1.8){const vx=dx/(dist||1),vz=dz/(dist||1);a.g.position.x+=vx*3.1*dt;a.g.position.z+=vz*3.1*dt;a.x=a.g.position.x;a.z=a.g.position.z;}
   else if(a.attackCooldown<=0){const armor=state.tools.hideArmor?5:9;state.health=clamp(state.health-armor,0,100);a.attackCooldown=1.8;notify('A wild boar gored you!');if(state.health<=0){state.health=55;state.hunger=clamp(state.hunger-12,0,100);state.thirst=clamp(state.thirst-12,0,100);player.position.set(4,0,5);notify('You were knocked down and woke beside the campfire.');}}
   a.g.rotation.y=-Math.atan2(dz,dx);
 }else if(a.kind==='deer'&&dist<12){
   const vx=-dx/(dist||1),vz=-dz/(dist||1);a.g.position.x+=vx*4.2*dt;a.g.position.z+=vz*4.2*dt;a.x=a.g.position.x;a.z=a.g.position.z;a.g.rotation.y=-Math.atan2(vz,vx);
 }else{
   a.g.position.x=a.x+Math.sin(a.phase)*2.2;
   a.g.position.z=a.z+Math.cos(a.phase*.7)*2.2;
   a.g.rotation.y=Math.atan2(Math.cos(a.phase)*1.5,-Math.sin(a.phase)*1.5);
 }
 a.g.position.y=terrainHeight(a.g.position.x,a.g.position.z);
});
let night=state.clock<6||state.clock>19;let daylight=night?.22:state.clock<8?(state.clock-6)/2:state.clock>17?(19-state.clock)/2:1;sun.intensity=(.35+daylight*2.8)*(weather.raining?.68:1);scene.background.set(night?'#182a38':'#a9bec6');scene.fog.color.set(night?'#182a38':weather.raining?'#7c9698':'#a9bec6');scene.fog.density=weather.raining?.009:night?.006:.0038;fireLight.intensity=2.7+Math.sin(elapsed*9)*.35;flame.scale.y=.9+Math.sin(elapsed*8)*.13;const shelterBuilt=state.structures.some(v=>v.type==='shelter'),toolReady=state.tools.axe||state.tools.spear,gardenBuilt=state.structures.some(v=>v.type==='garden');if(!shelterBuilt){$('#objective').textContent=state.wood>=8&&state.stone>=4?'Build your first lean-to':'Gather wood and stone';$('#hint').textContent=state.wood>=8&&state.stone>=4?'Open the build menu with B and make a shelter.':'Collect 8 wood and 4 stone to make a safe camp.';}else if(!toolReady){$('#objective').textContent='Craft a stone tool';$('#hint').textContent='Use C to make a stone axe or flint-tipped spear.';}else if(state.kills===0){$('#objective').textContent='Hunt your first animal';$('#hint').textContent='Watch for boars. They can fight back. A spear is safer.';}else if(!state.caveVisited){$('#objective').textContent='Explore the old stone cave';$('#hint').textContent='Look for the dark cave mouth among the rocks west of camp.';}else if(!state.tamedAnimals.length){$('#objective').textContent='Make a wild friend';$('#hint').textContent='Find a deer and offer it two berries with E.';}else if(!gardenBuilt){$('#objective').textContent='Plant a berry garden';$('#hint').textContent='Build a garden with B. Its berries ripen after the next dawn.';}else{$('#objective').textContent='Grow the valley camp';$('#hint').textContent='Gather, craft, explore, and survive alongside other players.';}let near=nearestResource();const rackNear=nearbyRack(),gardenNear=nearbyGarden();const deerNear=animals.find(a=>a.kind==='deer'&&!a.tamed&&a.g.position.distanceTo(player.position)<5);const caveNear=Math.hypot(player.position.x-(player.position.y<-5?caveExit.x:caveEntrance.x),player.position.z-(player.position.y<-5?caveExit.z:caveEntrance.z))<5;$('#prompt').textContent=locked?(caveNear?(player.position.y<-5?'E  ·  EXIT CAVE':'E  ·  ENTER CAVE'):rackNear?'E  ·  STORE ITEMS     G  ·  TAKE ITEMS':gardenNear?(state.day>=gardenNear.readyDay?'E  ·  HARVEST BERRIES':'BERRIES GROWING'):deerNear&&state.berries>=2?'E  ·  FEED DEER (2 BERRIES)':near?'E  ·  GATHER '+near.type.toUpperCase():''):'CLICK TO ENTER THE WILDERNESS';placedStructures.forEach(s=>{if(s.flame){s.flame.scale.y=.92+Math.sin(elapsed*8+s.x)*.12;s.light.intensity=2+Math.sin(elapsed*9+s.z)*.35;}});for(const plot of placedStructures.filter(p=>p.type==='garden'))if(plot.lastVisualDay!==state.day)renderGarden(plot);if(Math.floor(elapsed)%2===0)updateUI();autosave+=dt;if(autosave>30){autosave=0;saveGame();}renderer.render(scene,camera);}
if(state.position&&Number.isFinite(state.position.x)&&Number.isFinite(state.position.z))player.position.set(state.position.x,Number.isFinite(state.position.y)?state.position.y:0,state.position.z);updateUI();requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
