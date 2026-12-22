import * as THREE from 'three';
import './style.css';

type Room = { name: string; x: number; z: number; w: number; d: number; floor: number; color?: number };
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab8bd);
scene.fog = new THREE.Fog(0x9ab8bd, 38, 105);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.querySelector('#app')!.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe5f5f0, 0x596b60, 2.0));
const sun = new THREE.DirectionalLight(0xfff1d9, 2.5);
sun.position.set(-18, 32, 20); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45;
scene.add(sun);

const mats = {
  ground: new THREE.MeshStandardMaterial({ color: 0x657d67, roughness: 1 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0xc7c9c2, roughness: .95 }),
  floor: new THREE.MeshStandardMaterial({ color: 0xd9d9d0, roughness: .9 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xe8e9df, roughness: .92 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x3e9caa, roughness: .75 }),
  darkBlue: new THREE.MeshStandardMaterial({ color: 0x24616d, roughness: .8 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x7db7bc, roughness: .18, metalness: .1, transparent: true, opacity: .42 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x536b70, roughness: .85 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x98724c, roughness: .85 }),
  green: new THREE.MeshStandardMaterial({ color: 0x427b53, roughness: 1 }),
  trim: new THREE.MeshStandardMaterial({ color: 0xeff5ed, roughness: .7 }),
  black: new THREE.MeshStandardMaterial({ color: 0x27343a, roughness: .8 })
};
const building = new THREE.Object3D(); scene.add(building);
const floors: THREE.Object3D[] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
floors.forEach(g => building.add(g));
const roomLabels: THREE.Sprite[] = [];
const interactables: {mesh: THREE.Object3D; text: string}[] = [];

function box(parent: THREE.Object3D, x:number,y:number,z:number,w:number,h:number,d:number, mat:THREE.Material, cast=true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m;
}
function label(parent: THREE.Object3D, text:string, x:number,y:number,z:number, scale=1) {
  const c=document.createElement('canvas'); c.width=512;c.height=128;
  const ctx=c.getContext('2d')!; ctx.fillStyle='rgba(8,35,39,.84)';ctx.roundRect(4,4,504,120,18);ctx.fill();
  ctx.strokeStyle='rgba(160,232,208,.8)';ctx.lineWidth=3;ctx.stroke();
  ctx.font='bold  thirtypx Arial';ctx.font='bold 30px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f3fff8';
  const words=text.length>26?text.match(/.{1,25}(\s|$)/g):null;
  if(words && words.length>1){ctx.fillText(words[0].trim(),256,48);ctx.fillText(words.slice(1).join('').trim(),256,83)}else ctx.fillText(text,256,64);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  s.position.set(x,y,z);s.scale.set(3.8*scale,.95*scale,1);parent.add(s);roomLabels.push(s);return s;
}
function room(parent:THREE.Object3D, r:Room, y:number, wallH=2.8) {
  const floorMat = new THREE.MeshStandardMaterial({color:r.color ?? 0xd8d8ce,roughness:.95});
  box(parent,r.x,y-.12,r.z,r.w,.24,r.d,floorMat,false);
  const t=.18, h=wallH;
  // Four perimeter walls with a broad opening at the front; door gaps are visual, not collision-accurate.
  box(parent,r.x-r.w/2+t/2,y+h/2,r.z,t,h,r.d,mats.wall);
  box(parent,r.x+r.w/2-t/2,y+h/2,r.z,t,h,r.d,mats.wall);
  box(parent,r.x,y+h/2,r.z-r.d/2+t/2,r.w,h,t,mats.wall);
  box(parent,r.x,y+h/2,r.z+r.d/2-t/2,r.w*.34,h,t,mats.wall);
  box(parent,r.x-r.w*.33,y+h/2,r.z+r.d/2-t/2,r.w*.34,h,t,mats.wall);
  // blue upper fascia and window strip
  box(parent,r.x,y+h-.16,r.z-r.d/2-.02,r.w,.32,.12,mats.blue);
  const frontGlass=box(parent,r.x,y+1.35,r.z+r.d/2+.02,r.w*.30,1.65,.045,mats.glass,false);
  frontGlass.material=mats.glass;
  label(parent,r.name,r.x,y+2.05,r.z, .78);
  const marker=box(parent,r.x,y+.18,r.z+r.d/2+.65,.7,.35,.18,mats.darkBlue,false);
  interactables.push({mesh:marker,text:`${r.name} · Tekan E untuk melihat area ini`});
}
function corridor(parent:THREE.Object3D,x:number,z:number,w:number,d:number,y:number) {
  box(parent,x,y-.11,z,w,.22,d,mats.concrete,false);
  box(parent,x,y+2.75,z-d/2,w, .25,.16,mats.blue);
}
function stairs(parent:THREE.Object3D,x:number,z:number,y:number) {
  const g=new THREE.Object3D();parent.add(g);
  for(let i=0;i<12;i++) box(g,x,y+i*.22,z-i*.48,3,.22,.48,mats.concrete);
  box(g,x+1.55,y+1.35,z-2.7,.12,2.7,5.9,mats.darkBlue);
  label(g,'TANGGA ANTAR LANTAI',x,y+3,z-2.8,.7);
}
function desk(parent:THREE.Object3D,x:number,y:number,z:number) {
  box(parent,x,y+.48,z,.95,.12,.55,mats.wood);box(parent,x,y+.23,z,.1,.46,.1,mats.black);box(parent,x,y+.23,z,.1,.46,.1,mats.black);
}
function classroomFurniture(parent:THREE.Object3D,x:number,y:number,z:number,rows=3,cols=3) {
  for(let a=0;a<rows;a++)for(let b=0;b<cols;b++){
    const xx=x+(b-(cols-1)/2)*1.55,zz=z+(a-(rows-1)/2)*1.5;
    desk(parent,xx,y,zz);
    box(parent,xx,y+.27,zz+.48,.55,.5,.12,mats.wood);
  }
}
function tree(x:number,z:number) {
  const g=new THREE.Object3D();scene.add(g);g.position.set(x,0,z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.2,8),mats.wood);trunk.position.y=1.1;trunk.castShadow=true;g.add(trunk);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35,1),mats.green);crown.position.y=2.8;crown.castShadow=true;g.add(crown);
}
function buildFloor1(){
 const g=floors[0], y=0;
 // Site and first-floor plan: lobby + TU in the front-right wing, mosque and washrooms to the left.
 room(g,{name:'MASJID ANNAS BIN MALIK',x:-12,z:4,w:8,d:7,floor:1,color:0xd9d7c8},y,3.4);
 room(g,{name:'WC PRIA',x:-6,z:4,w:3,d:4,floor:1},y);
 room(g,{name:'WC WANITA',x:-2.5,z:4,w:3,d:4,floor:1},y);
 room(g,{name:'LOBBY + TANGGA LANTAI 2',x:4,z:3,w:7,d:7,floor:1},y,3.6);
 room(g,{name:'RUANG STAF TATA USAHA',x:11,z:3,w:7,d:7,floor:1},y,3.6);
 corridor(g,4,9,18,2,y);
 stairs(g,4,1,y+.2);
 label(g,'LANTAI 1',0,4.1,-7,1.2);
 desk(g,10,.15,1);desk(g,12,.15,1);
}
function buildFloor2(){
 const g=floors[1], y=4.1;
 // Long teaching corridor with administration/support rooms along the front and classrooms opposite.
 const rooms:Room[]=[
  {name:'RUANG 2',x:-17,z:0,w:4,d:5,floor:2},{name:'OSIS DAN UKS',x:-13,z:0,w:3.5,d:5,floor:2},
  {name:'WAKASIS DAN BK',x:-9.5,z:0,w:3.5,d:5,floor:2},{name:'RUANG KEPALA SEKOLAH',x:-5.5,z:0,w:4,d:5,floor:2},
  {name:'RUANG WAKIL KEPALA SEKOLAH',x:-1,z:0,w:5,d:5,floor:2},{name:'RUANG 3',x:5,z:0,w:4,d:5,floor:2},
  {name:'RUANG 4',x:9.5,z:0,w:4,d:5,floor:2},{name:'RUANG 5',x:14,z:0,w:4,d:5,floor:2},
  {name:'RUANG 6',x:18.5,z:0,w:4,d:5,floor:2},{name:'RUANG 7',x:24,z:0,w:4,d:5,floor:2},
  {name:'RUANG 8',x:28.5,z:0,w:4,d:5,floor:2},{name:'RUANG 9',x:33,z:0,w:4,d:5,floor:2},
  {name:'RUANG GURU',x:39,z:0,w:5,d:5,floor:2},{name:'WC',x:44,z:0,w:2,d:5,floor:2},
  {name:'PERPUSTAKAAN',x:49,z:0,w:5,d:5,floor:2},{name:'RUANG 10',x:54,z:0,w:4,d:5,floor:2},
  {name:'RUANG 11',x:59,z:0,w:4,d:5,floor:2}
 ];
 rooms.forEach(r=>room(g,r,y,2.9));
 corridor(g,20,3.1,82,2.1,y);
 room(g,{name:'RUANG 1',x:-17,z:5.4,w:4,d:4,floor:2},y);
 room(g,{name:'KELAS AKC',x:12,z:6.7,w:5,d:4.3,floor:2},y);
 room(g,{name:'KELAS AKI',x:17,z:6.7,w:5,d:4.3,floor:2},y);
 stairs(g,20,8,y+.2);
 label(g,'LANTAI 2',20,y+4.1,-5,1.2);
 // Furniture in a few representative rooms
 classroomFurniture(g,5,y,0,2,2);classroomFurniture(g,14,y,0,2,2);classroomFurniture(g,49,y,0,2,2);
}
function buildFloor3(){
 const g=floors[2], y=8.2;
 // Shape follows the user's plan: west-to-east WC, language lab, stair, AKL, long corridor, warehouse/server.
 room(g,{name:'WC',x:-17,z:0,w:3,d:4,floor:3},y);
 room(g,{name:'LAB BAHASA',x:-12,z:0,w:5,d:4,floor:3},y);
 stairs(g,-5,4,y+.2);
 room(g,{name:'LAB AKL',x:0,z:0,w:5,d:4,floor:3},y);
 corridor(g,12,0,19,4,y);
 room(g,{name:'GUDANG',x:23,z:0,w:5,d:4,floor:3},y);
 room(g,{name:'RUANG SERVER',x:29,z:0,w:7,d:4,floor:3},y);
 corridor(g,29,2.7,13,1.3,y);
 corridor(g,7,5.2,3,7,y);
 room(g,{name:'LAB AKC',x:12,z:5.3,w:5,d:4,floor:3},y);
 room(g,{name:'LAB TJKT',x:18,z:5.3,w:5,d:4,floor:3},y);
 corridor(g,24,5.3,3,4,y);
 room(g,{name:'LAB MPLB',x:12,z:10,w:5,d:4,floor:3},y);
 room(g,{name:'LAB PPLG',x:18,z:10,w:5,d:4,floor:3},y);
 corridor(g,24,10,3,4,y);
 label(g,'LANTAI 3',1,y+4.1,-6,1.2);
 // lab equipment
 for(const x of [12,18]){classroomFurniture(g,x,y,5.3,2,2);classroomFurniture(g,x,y,10,2,2)}
 for(let i=0;i<4;i++){box(g,27.2,y+.55,-.9+i*.9,.65,.9,.65,mats.black);box(g,27.2,y+1.05,-.9+i*.9,.58,.07,.58,mats.blue)}
}
buildFloor1();buildFloor2();buildFloor3();

// FASE 3: interior tematik, papan nama, dan karakter sekolah.
function signBoard(parent:THREE.Object3D,x:number,y:number,z:number,title:string,w=2.2){
  box(parent,x,y,z,w,1.0,.10,mats.darkBlue);
  const c=document.createElement('canvas');c.width=512;c.height=220;const ctx=c.getContext('2d')!;
  ctx.fillStyle='#123b43';ctx.fillRect(0,0,512,220);ctx.strokeStyle='#a4e9cf';ctx.lineWidth=8;ctx.strokeRect(8,8,496,204);
  ctx.fillStyle='#f5fff9';ctx.textAlign='center';ctx.font='bold 31px Arial';title.split('|').forEach((line,i)=>ctx.fillText(line,256,88+i*48));
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(w-.12,.88),new THREE.MeshBasicMaterial({map:tex}));panel.position.set(x,y,z+.061);parent.add(panel);
}
function pcDesk(parent:THREE.Object3D,x:number,y:number,z:number){
  desk(parent,x,y,z);box(parent,x,y+.98,z-.08,.72,.48,.08,mats.black);
  box(parent,x,y+.99,z-.025,.62,.37,.025,new THREE.MeshStandardMaterial({color:0x397e88,emissive:0x102c35}));
  box(parent,x,y+.29,z+.55,.55,.52,.12,mats.wood);
}
function bookShelf(parent:THREE.Object3D,x:number,y:number,z:number){
  box(parent,x,y+1.2,z,1.8,2.4,.38,mats.wood);
  for(let i=0;i<4;i++){box(parent,x,y+.48+i*.48,z+.22,1.72,.055,.45,mats.darkBlue);
    for(let j=0;j<5;j++)box(parent,x-.68+j*.32,y+.72+i*.48,z+.22,.22,.42,.22,new THREE.MeshStandardMaterial({color:[0x477b78,0xb18a59,0x52709a,0x9a655e,0x78935f][j]}));}
}
function serverRack(parent:THREE.Object3D,x:number,y:number,z:number){
  box(parent,x,y+1.25,z,.9,2.5,.85,mats.black);box(parent,x,y+1.25,z+.44,.78,2.32,.04,mats.darkBlue);
  for(let i=0;i<5;i++){box(parent,x,y+.38+i*.42,z+.48,.64,.25,.035,mats.black,false);
    for(let j=0;j<3;j++){const led=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),new THREE.MeshBasicMaterial({color:j===0?0x71f0b2:0x6aa8d9}));led.position.set(x-.22+j*.2,y+.38+i*.42,z+.52);parent.add(led);}}
}
function addInteriorDetails(){
 const f1=floors[0];signBoard(f1,11,2.25,6.45,'TATA USAHA|PELAYANAN ADMINISTRASI',2.8);
 for(const x of [9,11.5,14]){desk(f1,x,.05,2.2);box(f1,x,.85,1.92,.65,.52,.05,mats.black);}
 signBoard(f1,-12,2.35,7.48,'MASJID|ANNAS BIN MALIK',2.8);
 const f2=floors[1];signBoard(f2,-1,6.35,2.48,'RUANG WAKIL|KEPALA SEKOLAH',2.6);
 signBoard(f2,39,6.25,2.48,'RUANG GURU',2.4);for(const x of [37,39,41])desk(f2,x,4.15,.2);
 for(const x of [47,49,51])bookShelf(f2,x,4.1,-.9);signBoard(f2,49,6.3,2.48,'PERPUSTAKAAN',2.4);
 for(const x of [5,14,24,29,33,54,59]){classroomFurniture(f2,x,4.1,0,2,2);signBoard(f2,x,6.25,2.48,'RUANG KELAS',1.8);}
 const f3=floors[2];const labs=[{x:0,z:0,n:'LAB AKL'},{x:12,z:5.3,n:'LAB AKC'},{x:18,z:5.3,n:'LAB TJKT'},{x:12,z:10,n:'LAB MPLB'},{x:18,z:10,n:'LAB PPLG'}];
 for(const lab of labs){for(let row=0;row<2;row++)for(let col=0;col<2;col++)pcDesk(f3,lab.x-1.25+col*2.5,8.2,lab.z-1+row*1.8);signBoard(f3,lab.x,10.45,lab.z+1.75,lab.n,2.0);}
 for(const x of [26.2,27.4,28.6,29.8])serverRack(f3,x,8.2,-.25);signBoard(f3,28,10.55,2.0,'RUANG SERVER',2.3);
 for(let row=0;row<2;row++)for(let col=0;col<3;col++){const x=-13.4+col*1.35,z=-.8+row*1.6;desk(f3,x,8.2,z);box(f3,x,9.1,z-.12,.55,.35,.05,mats.black);}
 signBoard(f3,-12,10.45,1.72,'LAB BAHASA',2.2);
 for(let i=0;i<3;i++){box(f3,22.1,9.25,-1.25+i*1.1,1.3,1.9,.42,mats.wood);for(let j=0;j<3;j++)box(f3,22.1,8.55+j*.48,-1.0+i*1.1,1.15,.05,.48,mats.darkBlue);}
 signBoard(f3,23,10.35,1.72,'GUDANG',1.8);
}
addInteriorDetails();
function makeNpc(x:number,y:number,z:number,shirt:number,role:string){
 const npc=new THREE.Object3D();scene.add(npc);npc.position.set(x,y,z);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.62,4,8),new THREE.MeshStandardMaterial({color:shirt,roughness:.8}));torso.position.y=.94;torso.castShadow=true;npc.add(torso);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.25,14,12),new THREE.MeshStandardMaterial({color:0xc98f6b}));face.position.y=1.62;face.castShadow=true;npc.add(face);
 label(npc,role,0,2.2,0,.52);return npc;
}
const schoolNpcs=[
 {mesh:makeNpc(7,0,14,0x386b9b,'SISWA'),x:7,z:14,p:0},
 {mesh:makeNpc(14,4.1,2,0x397b62,'GURU'),x:14,z:2,p:1.7},
 {mesh:makeNpc(15,8.2,7,0x9a7540,'SISWA TJKT'),x:15,z:7,p:3.2}
];


// Exterior campus grounds
box(scene,0,-.45,0,145,.7,72,mats.ground,false);
box(scene,0,-.08,16,55,.18,12,mats.concrete,false);
box(scene,0,-.02,23,27,.16,2.2,mats.darkBlue,false);
for(let i=0;i<9;i++){tree(-30+i*7,-13);tree(-30+i*7,20)}
// Front entrance gate and sign
box(scene,0,1.5,27,18,3,.35,mats.darkBlue);
box(scene,0,3.2,27,18,.45,.65,mats.blue);
label(scene,'SMK MUHAMMADIYAH 1 KOTA SUKABUMI',0,3.5,26.6,1.1);
for(const x of [-8.7,8.7])box(scene,x,1.5,27,.5,3,.7,mats.concrete);
// Exterior building mass / blue facade bands
box(scene,20,5.95,3,86,.22,15,mats.blue,false);
box(scene,20,10.05,3,86,.22,15,mats.blue,false);
box(scene,20,14.15,3,86,.22,15,mats.blue,false);
box(scene,20,16.1,3,86,.35,15,mats.roof,false);

// Player capsule-like character
const player=new THREE.Object3D();scene.add(player);player.position.set(3,0,18);
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.75,4,8),new THREE.MeshStandardMaterial({color:0x254b78,roughness:.8}));body.position.y=1.0;body.castShadow=true;player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.29,16,12),new THREE.MeshStandardMaterial({color:0xd7a77f}));head.position.y=1.72;head.castShadow=true;player.add(head);
const hair=new THREE.Mesh(new THREE.SphereGeometry(.3,16,8,0,Math.PI*2,0,Math.PI*.48),mats.black);hair.position.y=1.82;player.add(hair);
const cameraTarget=new THREE.Vector3();
let yaw=0,pitch=-.12,thirdPerson=true,focusedFloor=1,locked=false;
const keys=new Set<string>();
const floorLabel=document.querySelector('#floorLabel') as HTMLElement;
const prompt=document.querySelector('#prompt') as HTMLElement;
const camButton=document.querySelector('#cameraButton') as HTMLButtonElement;
function setFocus(n:number){focusedFloor=n;floorLabel.textContent=`LANTAI ${n}`;floors.forEach((f,i)=>{f.visible=true;f.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material as THREE.Material;if('transparent' in m && m.transparent)m.opacity=(i===n-1?1:.20);}})});player.position.y=(n-1)*4.1;}
setFocus(1);
function toggleCamera(){thirdPerson=!thirdPerson;camButton.textContent=`Kamera: ${thirdPerson?'Orang Ketiga':'Orang Pertama'}`;}
camButton.addEventListener('click',toggleCamera);
addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyC')toggleCamera();if(e.code==='Digit1')setFocus(1);if(e.code==='Digit2')setFocus(2);if(e.code==='Digit3')setFocus(3);if(e.code==='KeyE')interact();});
addEventListener('keyup',e=>keys.delete(e.code));
renderer.domElement.addEventListener('click',()=>{if(!locked)renderer.domElement.requestPointerLock();});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',e=>{if(!locked)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=THREE.MathUtils.clamp(pitch,-.8,.55);});
function interact(){
 let nearest:{d:number;text:string}|null=null;
 for(const item of interactables){const p=new THREE.Vector3();item.mesh.getWorldPosition(p);const d=p.distanceTo(player.position);if(d<5&&(!nearest||d<nearest.d))nearest={d,text:item.text};}
 for(const npc of schoolNpcs){const d=npc.mesh.position.distanceTo(player.position);if(d<3.8&&(!nearest||d<nearest.d))nearest={d,text:'Halo! Selamat datang di SMK Muhammadiyah 1. Ayo jelajahi sekolah!'};}
 prompt.textContent=nearest?nearest.text:'Belum ada objek interaksi di dekatmu. Dekati papan nama ruangan atau karakter sekolah.';
}
let elapsed=0;
function animate(){
 requestAnimationFrame(animate);
 elapsed+=0.016;
 schoolNpcs.forEach(npc=>{npc.mesh.position.x=npc.x+Math.sin(elapsed*.45+npc.p)*.55;npc.mesh.position.z=npc.z+Math.cos(elapsed*.35+npc.p)*.35;npc.mesh.rotation.y=Math.sin(elapsed*.45+npc.p)*.5;});
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=new THREE.Vector3();
 if(keys.has('KeyW'))move.add(forward);if(keys.has('KeyS'))move.sub(forward);if(keys.has('KeyD'))move.add(right);if(keys.has('KeyA'))move.sub(right);
 if(move.lengthSq()>0){move.normalize().multiplyScalar((keys.has('ShiftLeft')||keys.has('ShiftRight')?8:4.3)*.016);player.position.add(move);player.rotation.y=Math.atan2(move.x,move.z);}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-34,65);player.position.z=THREE.MathUtils.clamp(player.position.z,-20,30);
 const eye=player.position.clone().add(new THREE.Vector3(0,thirdPerson?2.5:1.62,0));
 if(thirdPerson){const offset=new THREE.Vector3(Math.sin(yaw)*7,3.2,Math.cos(yaw)*7);camera.position.lerp(eye.clone().add(offset),.13);camera.lookAt(eye.clone().add(new THREE.Vector3(0,-.25,0)));}
 else{camera.position.copy(eye);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
setTimeout(()=>document.querySelector('#loading')?.classList.add('hidden'),900);
