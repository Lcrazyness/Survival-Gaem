import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const SKIN = [0x9c6848,0x79503a,0xb77c56,0x624332,0xd09568];
const CLOTH = [0x65513a,0x6d4935,0x51583e,0x80613c,0x4b5147,0x794b3c,0x8a7954];
const HAIR = [0x241b16,0x38271b,0x4b3020,0x1a1714,0x57402a];

function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function material(color, roughness=0.92) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}
function block(parent, name, size, position, mat, bevel=0.055) {
  const radius = Math.max(0.012, Math.min(bevel, size[0]*0.22, size[1]*0.22, size[2]*0.22));
  const geo = new RoundedBoxGeometry(size[0], size[1], size[2], 3, radius);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function ball(parent, name, size, position, mat) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function limb(parent, name, width, height, depth, y, mat, radius=0.045) {
  return block(parent, name, [width,height,depth], [0,y,0], mat, radius);
}
function strand(parent, x, y, z, length, width, mat, angle=0) {
  const m = block(parent, 'Hair lock', [width,length,width], [x,y,z], mat, Math.min(width*.38,.035));
  m.rotation.z = angle;
  return m;
}

/**
 * Every person shares the same softly rounded block-rig silhouette.
 * Clothing pieces are separate outer layers, so they never replace or swallow
 * the underlying shoulder/arm/leg joints.
 */
export function createCavemanCharacter(options={}) {
  const seed = options.seed ?? 7;
  const random = seeded(seed);
  const skinColor = options.skin ?? SKIN[Math.floor(random()*SKIN.length)];
  const clothColor = options.cloth ?? CLOTH[Math.floor(random()*CLOTH.length)];
  const hairColor = options.hair ?? HAIR[Math.floor(random()*HAIR.length)];
  const hairStyle = options.hairStyle ?? ['shaggy','braids','crop','topknot','long'][Math.floor(random()*5)];
  const outfit = options.outfit ?? Math.floor(random()*5);
  const beard = options.beard ?? (random() > .48);
  const accessory = options.accessory ?? Math.floor(random()*4);

  const root = new THREE.Group();
  root.name = options.name || 'Caveman';
  const joints = {};
  const skin = material(skinColor);
  const skinShade = material(new THREE.Color(skinColor).multiplyScalar(.78));
  const cloth = material(clothColor);
  const clothLight = material(new THREE.Color(clothColor).multiplyScalar(1.23));
  const clothDark = material(new THREE.Color(clothColor).multiplyScalar(.68));
  const hair = material(hairColor);
  const belt = material(0x493323);
  const bone = material(0xd2c29a);
  const eye = material(0x201914,.55);
  const white = material(0xe4d6bd,.6);

  // Lower body and tunic core.
  const pelvis = new THREE.Group();
  pelvis.name = 'Pelvis joint';
  pelvis.position.y = 1.18;
  root.add(pelvis);
  joints.pelvis = pelvis;
  block(pelvis, 'Pelvis body', [.65,.36,.45], [0,0,0], skinShade, .075);
  block(pelvis, 'Hide belt', [.72,.105,.49], [0,.12,0], belt, .035);
  block(pelvis, 'Belt front strap', [.71,.055,.025], [0,.12,-.255], clothLight, .014);
  block(pelvis, 'Front hide flap', [.43,.46,.045], [0,-.19,-.26], cloth, .035);
  block(pelvis, 'Side hide flap L', [.12,.35,.38], [-.31,-.17,0], clothDark, .03);
  block(pelvis, 'Side hide flap R', [.12,.35,.38], [.31,-.17,0], clothDark, .03);
  block(pelvis, 'Belt pouch', [.19,.19,.16], [.28,.03,-.29], clothDark, .035);

  const torso = new THREE.Group();
  torso.name = 'Spine joint';
  torso.position.y = 1.64;
  root.add(torso);
  joints.torso = torso;
  block(torso, 'Torso core', [.78,.88,.46], [0,0,0], skin, .085);
  // Main outer tunic and front panel are deliberately larger than the body.
  block(torso, 'Outer hide tunic', [.86,.91,.52], [0,-.01,0], cloth, .095);
  block(torso, 'Tunic front panel', [.64,.67,.035], [0,-.055,-.272], clothLight, .045);
  block(torso, 'Tunic hem', [.9,.13,.55], [0,-.43,0], clothDark, .045);
  block(torso, 'Cross-body hide strap', [.115,.91,.58], [-.18,0,-.018], clothDark, .035).rotation.z = -.22;
  // The wide, softened pelt gives the shoulders a rounded silhouette.
  block(torso, 'Rounded shoulder mantle', [1.13,.29,.61], [0,.34,0], outfit%2===0?clothDark:clothLight, .12);
  ball(torso, 'Left shoulder pelt', [.22,.2,.31], [-.47,.28,0], clothLight);
  ball(torso, 'Right shoulder pelt', [.22,.2,.31], [.47,.28,0], clothLight);
  if (outfit===1 || outfit===4) {
    block(torso, 'Chest fur collar', [.91,.18,.59], [0,.27,-.015], clothLight, .08);
  }
  if (outfit===2 || outfit===4) {
    block(torso, 'Asymmetric chest guard', [.29,.53,.075], [.25,-.02,-.31], clothDark, .035).rotation.z = -.12;
  }

  // Neck, head, and readable face.
  const neck = new THREE.Group();
  neck.name='Neck joint';
  neck.position.set(0,2.1,0);
  root.add(neck);
  joints.neck=neck;
  block(neck,'Neck',[.24,.25,.25],[0,0,0],skin,.045);
  const head = new THREE.Group();
  head.name='Head joint';
  head.position.set(0,2.35,0);
  root.add(head);
  joints.head=head;
  block(head,'Block-shaped head',[.53,.56,.49],[0,0,0],skin,.085);
  block(head,'Jaw',[.43,.19,.43],[0,-.18,-.025],skinShade,.055);
  block(head,'Nose',[.105,.15,.11],[0,-.005,-.292],skin,.035);
  for (const side of [-1,1]) {
    ball(head,'Ear',[.085,.12,.09],[side*.285,.005,0],skinShade);
    ball(head,'Eye socket',[.105,.075,.035],[side*.125,.075,-.25],skinShade);
    ball(head,'Eye',[.047,.046,.025],[side*.125,.075,-.279],eye);
    block(head,'Brow',[.145,.045,.055],[side*.125,.145,-.27],hair,.018);
  }
  if (beard) {
    block(head,'Beard chin',[.39,.22,.12],[0,-.27,-.22],hair,.055);
    for (let i=0;i<5;i++) block(head,'Beard texture',[.045,.15,.035],[-.16+i*.08,-.29,-.292],hair,.015);
  }
  // Hair is built from individual locks, not a featureless cap.
  if (hairStyle==='crop') {
    block(head,'Short hair crown',[.57,.17,.54],[0,.265,.005],hair,.075);
    for(let i=0;i<5;i++) strand(head,-.2+i*.1,.18,-.23,.17,.065,hair,-.12+i*.055);
  } else if (hairStyle==='topknot') {
    block(head,'Hair crown',[.57,.16,.54],[0,.26,.02],hair,.07);
    ball(head,'Topknot',[.17,.2,.17],[0,.43,.035],hair);
    for(let i=0;i<4;i++) strand(head,-.2+i*.13,.06,.22,.29,.07,hair,.08);
  } else if (hairStyle==='braids') {
    block(head,'Hair crown',[.57,.16,.53],[0,.26,.015],hair,.07);
    for(const side of [-1,1]) {
      for(let j=0;j<3;j++) {
        const braid=ball(head,'Braided hair bead',[.065,.11,.065],[side*(.22+j*.025),.02-j*.12,.02],hair);
      }
      strand(head,side*.24,-.16,.01,.35,.075,hair,side*.04);
    }
    for(let i=0;i<5;i++) strand(head,-.2+i*.1,.15,-.22,.18,.055,hair,.1);
  } else if (hairStyle==='long') {
    block(head,'Hair crown',[.57,.17,.54],[0,.26,.02],hair,.075);
    for(const side of [-1,1]) strand(head,side*.23,-.12,.04,.58,.105,hair,side*.06);
    for(let i=0;i<6;i++) strand(head,-.24+i*.095,.13,-.23,.24,.06,hair,.08);
  } else {
    block(head,'Hair crown',[.57,.2,.55],[0,.25,.025],hair,.08);
    for(let i=0;i<7;i++) strand(head,-.25+i*.083,.13,-.25-(i%2)*.025,.22+(i%3)*.04,.07,hair,-.18+i*.055);
    strand(head,-.22,-.015,.04,.36,.09,hair,-.1);
    strand(head,.22,-.015,.04,.34,.09,hair,.1);
  }

  // Articulated arms: shoulders, elbows, wrists and hands are real pivots.
  for (const side of [-1,1]) {
    const key = side<0?'left':'right';
    const shoulder = new THREE.Group();
    shoulder.name=key+' shoulder joint';
    shoulder.position.set(side*.52,1.94,0);
    root.add(shoulder);
    joints[key+'Arm']=shoulder;
    ball(shoulder,'Shoulder joint',[.19,.19,.19],[0,0,0],skinShade);
    block(shoulder,'Upper arm',[.27,.56,.31],[0,-.27,0],skin,.06);
    if (outfit===1 || outfit===3) {
      block(shoulder,'Hide upper arm sleeve',[.31,.37,.35],[0,-.18,0],clothDark,.06);
      block(shoulder,'Sleeve edge',[.32,.08,.36],[0,-.35,0],clothLight,.025);
    }
    const elbow = new THREE.Group();
    elbow.name=key+' elbow joint';
    elbow.position.y=-.54;
    shoulder.add(elbow);
    joints[key+'Elbow']=elbow;
    ball(elbow,'Elbow joint',[.13,.13,.13],[0,0,0],skinShade);
    block(elbow,'Forearm',[.235,.5,.27],[0,-.245,0],skin,.055);
    block(elbow,'Hide wrist wrap',[.255,.115,.29],[0,-.43,0],outfit%2?clothLight:clothDark,.03);
    const hand = new THREE.Group();
    hand.name=key+' wrist joint';
    hand.position.y=-.5;
    elbow.add(hand);
    joints[key+'Hand']=hand;
    block(hand,'Hand',[.22,.2,.27],[0,-.09,-.015],skin,.045);
    for(let f=0;f<3;f++) block(hand,'Finger',[.045,.105,.045],[-.065+f*.065,-.205,-.105],skinShade,.016);
    block(hand,'Thumb',[.06,.11,.06],[side*.13,-.105,-.045],skin,.018);
  }

  // Articulated legs match the same rectangular language.
  for (const side of [-1,1]) {
    const key=side<0?'left':'right';
    const thigh=new THREE.Group();
    thigh.name=key+' hip joint';
    thigh.position.set(side*.22,1.17,0);
    root.add(thigh);
    joints[key+'Leg']=thigh;
    block(thigh,'Thigh',[.32,.59,.38],[0,-.29,0],skin,.06);
    if (outfit===2 || outfit===3) {
      block(thigh,'Hide thigh wrap',[.35,.39,.41],[0,-.14,0],clothDark,.055);
    }
    const knee=new THREE.Group();
    knee.name=key+' knee joint';
    knee.position.y=-.58;
    thigh.add(knee);
    joints[key+'Knee']=knee;
    ball(knee,'Kneecap',[.15,.14,.17],[0,0,-.015],skinShade);
    block(knee,'Shin',[.25,.51,.3],[0,-.25,0],skin,.05);
    for(let w=0;w<2;w++) block(knee,'Ankle hide wrap',[.27,.065,.32],[0,-.39+w*.1,-.005],clothLight,.02);
    const foot=new THREE.Group();
    foot.name=key+' ankle joint';
    foot.position.y=-.51;
    knee.add(foot);
    joints[key+'Foot']=foot;
    block(foot,'Hide sandal',[.29,.13,.43],[0,-.045,-.055],belt,.04);
    block(foot,'Sandal toe strap',[.27,.075,.09],[0,.02,-.2],clothLight,.025);
  }

  // Primitive personal details vary between people.
  if(accessory===0) {
    const necklace=block(torso,'Bone necklace',[.46,.045,.035],[0,.25,-.31],bone,.015);
    for(let i=0;i<3;i++) ball(torso,'Tooth pendant',[.055,.105,.045],[-.1+i*.1,.17,-.34],bone);
  } else if(accessory===1) {
    ball(head,'Ear bone ornament',[.045,.12,.045],[.29,-.06,-.03],bone);
  } else if(accessory===2) {
    block(torso,'Shoulder bone pin',[.07,.24,.07],[-.36,.23,-.33],bone,.018).rotation.z=-.35;
  }

  return { root, joints, seed, hairStyle, outfit, currentClip:'Idle' };
}

/** Lightweight procedural walk/idle poses used while an imported GLB clip is unavailable. */
export function animateCaveman(rig, time, speed=0, sprinting=false) {
  if (!rig?.joints) return;
  const j=rig.joints;
  const movement=THREE.MathUtils.clamp(speed/6.2,0,1);
  const stride=Math.sin(time*(sprinting?11:8));
  const amount=movement*(sprinting?1.0:.72);
  const idle=Math.sin(time*2.2)*.025;
  j.torso.rotation.x = -movement*.04 + idle;
  j.torso.rotation.z = Math.sin(time*1.1)*.012;
  j.head.rotation.x = Math.sin(time*1.7)*.018;
  for (const [key,sign] of [['left',1],['right',-1]]) {
    j[key+'Arm'].rotation.x = stride*amount*.72*sign + (1-movement)*Math.sin(time*1.5+sign)*.025;
    j[key+'Arm'].rotation.z = sign*(.035 + movement*.04);
    j[key+'Elbow'].rotation.x = -movement*.25 + Math.max(0,stride*sign)*movement*.22;
    j[key+'Leg'].rotation.x = -stride*amount*.66*sign;
    j[key+'Knee'].rotation.x = Math.max(0,stride*sign)*amount*.65;
    j[key+'Foot'].rotation.x = -Math.max(0,-stride*sign)*amount*.22;
  }
  rig.root.position.y = Math.abs(stride)*movement*.035 + Math.sin(time*2)*.006;
}
