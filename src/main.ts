import * as THREE from 'three';
import './style.css';
import { getPlayerName, isCloudConfigured, readOnlineCount, sendPresence } from './cloud';

type Room = { name: string; x: number; z: number; w: number; d: number; floor: number; color?: number };
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb8d0d4);
scene.fog = new THREE.Fog(0xb8d0d4, 58, 145);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.autoUpdate = true;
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
  black: new THREE.MeshStandardMaterial({ color: 0x27343a, roughness: .8 }),
  facade: new THREE.MeshStandardMaterial({ color: 0xdce5e2, roughness: .82 }),
  windowFrame: new THREE.MeshStandardMaterial({ color: 0x234e58, metalness: .35, roughness: .42 }),
  asphalt: new THREE.MeshStandardMaterial({ color: 0x343f42, roughness: 1 }),
  paving: new THREE.MeshStandardMaterial({ color: 0xb9c2bc, roughness: 1 }),
  accent: new THREE.MeshStandardMaterial({ color: 0x78c6c0, roughness: .65 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x3d7652, roughness: 1 })
};
const building = new THREE.Group(); scene.add(building);
const floors: THREE.Group[] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
floors.forEach(g => building.add(g));
const roomLabels: THREE.Sprite[] = [];
const interactables: {mesh: THREE.Object3D; text: string}[] = [];

function box(parent: THREE.Group, x:number,y:number,z:number,w:number,h:number,d:number, mat:THREE.Material, cast=true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m;
}
function label(parent: THREE.Group, text:string, x:number,y:number,z:number, scale=1) {
  const c=document.createElement('canvas'); c.width=512;c.height=128;
  const ctx=c.getContext('2d')!; ctx.fillStyle='rgba(8,35,39,.84)';ctx.roundRect(4,4,504,120,18);ctx.fill();
  ctx.strokeStyle='rgba(160,232,208,.8)';ctx.lineWidth=3;ctx.stroke();
  ctx.font='bold 30px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f3fff8';
  const words=text.length>26?text.match(/.{1,25}(\s|$)/g):null;
  if(words && words.length>1){ctx.fillText(words[0].trim(),256,48);ctx.fillText(words.slice(1).join('').trim(),256,83)}else ctx.fillText(text,256,64);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  s.position.set(x,y,z);s.scale.set(3.8*scale,.95*scale,1);parent.add(s);roomLabels.push(s);return s;
}
function room(parent:THREE.Group, r:Room, y:number, wallH=2.8) {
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
function corridor(parent:THREE.Group,x:number,z:number,w:number,d:number,y:number) {
  box(parent,x,y-.11,z,w,.22,d,mats.concrete,false);
  box(parent,x,y+2.75,z-d/2,w, .25,.16,mats.blue);
}
function stairs(parent:THREE.Group,x:number,z:number,y:number) {
  const g=new THREE.Group();parent.add(g);
  for(let i=0;i<12;i++) box(g,x,y+i*.22,z-i*.48,3,.22,.48,mats.concrete);
  box(g,x+1.55,y+1.35,z-2.7,.12,2.7,5.9,mats.darkBlue);
  label(g,'TANGGA ANTAR LANTAI',x,y+3,z-2.8,.7);
}
function desk(parent:THREE.Group,x:number,y:number,z:number) {
  box(parent,x,y+.48,z,.95,.12,.55,mats.wood);box(parent,x,y+.23,z,.1,.46,.1,mats.black);box(parent,x,y+.23,z,.1,.46,.1,mats.black);
}
function classroomFurniture(parent:THREE.Group,x:number,y:number,z:number,rows=3,cols=3) {
  for(let a=0;a<rows;a++)for(let b=0;b<cols;b++){
    const xx=x+(b-(cols-1)/2)*1.55,zz=z+(a-(rows-1)/2)*1.5;
    desk(parent,xx,y,zz);
    box(parent,xx,y+.27,zz+.48,.55,.5,.12,mats.wood);
  }
}
function tree(x:number,z:number) {
  const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.2,8),mats.wood);trunk.position.y=1.1;trunk.castShadow=true;g.add(trunk);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35,2),mats.leaf);crown.position.y=2.8;crown.scale.set(1.05,1.2,1.0);crown.castShadow=true;g.add(crown);
  const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(.85,1),mats.green);crown2.position.set(.55,3.25,.15);crown2.castShadow=true;g.add(crown2);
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
function signBoard(parent:THREE.Group,x:number,y:number,z:number,title:string,w=2.2){
  box(parent,x,y,z,w,1.0,.10,mats.darkBlue);
  const c=document.createElement('canvas');c.width=512;c.height=220;const ctx=c.getContext('2d')!;
  ctx.fillStyle='#123b43';ctx.fillRect(0,0,512,220);ctx.strokeStyle='#a4e9cf';ctx.lineWidth=8;ctx.strokeRect(8,8,496,204);
  ctx.fillStyle='#f5fff9';ctx.textAlign='center';ctx.font='bold 31px Arial';title.split('|').forEach((line,i)=>ctx.fillText(line,256,88+i*48));
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(w-.12,.88),new THREE.MeshBasicMaterial({map:tex}));panel.position.set(x,y,z+.061);parent.add(panel);
}
function pcDesk(parent:THREE.Group,x:number,y:number,z:number){
  desk(parent,x,y,z);box(parent,x,y+.98,z-.08,.72,.48,.08,mats.black);
  box(parent,x,y+.99,z-.025,.62,.37,.025,new THREE.MeshStandardMaterial({color:0x397e88,emissive:0x102c35}));
  box(parent,x,y+.29,z+.55,.55,.52,.12,mats.wood);
}
function bookShelf(parent:THREE.Group,x:number,y:number,z:number){
  box(parent,x,y+1.2,z,1.8,2.4,.38,mats.wood);
  for(let i=0;i<4;i++){box(parent,x,y+.48+i*.48,z+.22,1.72,.055,.45,mats.darkBlue);
    for(let j=0;j<5;j++)box(parent,x-.68+j*.32,y+.72+i*.48,z+.22,.22,.42,.22,new THREE.MeshStandardMaterial({color:[0x477b78,0xb18a59,0x52709a,0x9a655e,0x78935f][j]}));}
}
function serverRack(parent:THREE.Group,x:number,y:number,z:number){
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
 const npc=new THREE.Group();scene.add(npc);npc.position.set(x,y,z);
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
// FASE 4 — arsitektur eksterior semi-realistis.
// Massa bangunan, garis fasad, kisi jendela, kanopi, balkon, dan detail skala manusia.
box(scene,20,2.0,3,86,4.0,15,mats.facade,false);
box(scene,20,6.1,3,86,4.0,15,mats.facade,false);
box(scene,20,10.2,3,86,4.0,15,mats.facade,false);
for (const y of [4.08,8.18,12.28]) {
  box(scene,20,y,3,87,.22,15,mats.blue,false);
  box(scene,20,y+.15,10.58,87,.10,.22,mats.trim,false);
}
box(scene,20,14.32,3,87,.42,15,mats.roof,false);
box(scene,20,14.58,3,87,.12,15,mats.darkBlue,false);
// Repeating window bays along the main front elevation.
for(let floor=0;floor<3;floor++){
  const baseY=.85+floor*4.1;
  for(let x=-20;x<=61;x+=4.1){
    box(scene,x,baseY+1.35,10.58,2.55,1.85,.16,mats.windowFrame,false);
    box(scene,x,baseY+1.35,10.48,2.32,1.62,.06,mats.glass,false);
    box(scene,x,baseY+1.35,10.40,.055,1.68,.07,mats.trim,false);
    box(scene,x,baseY+1.35,10.40,2.38,.055,.07,mats.trim,false);
  }
}
// Vertical facade pilasters and shaded entrance canopy.
for(let x=-22;x<=63;x+=8.2) box(scene,x,7.1,10.68,.28,14.1,.42,mats.trim,false);
box(scene,3.5,3.75,12.1,13.5,.28,4.1,mats.darkBlue,false);
box(scene,3.5,3.92,12.1,13.8,.10,4.25,mats.blue,false);
for(const x of [-2.7,9.7]) box(scene,x,2.0,13.65,.24,3.9,.24,mats.trim,false);
// Entrance glazing and double doors.
box(scene,3.5,1.75,10.72,5.8,3.25,.12,mats.windowFrame,false);
box(scene,2.15,1.72,10.63,2.45,2.95,.06,mats.glass,false);
box(scene,4.85,1.72,10.63,2.45,2.95,.06,mats.glass,false);
box(scene,3.5,1.72,10.55,.08,3.0,.08,mats.trim,false);
box(scene,3.5,3.28,10.55,5.6,.08,.08,mats.trim,false);
// Balcony rails and small ledges create depth on the upper floors.
for(const y of [4.55,8.65]){
  box(scene,20,y,11.35,82,.12,1.35,mats.concrete,false);
  box(scene,20,y+.55,12.0,82,.10,.10,mats.darkBlue,false);
  for(let x=-20;x<61;x+=2.5) box(scene,x,y+.28,12.0,.055,.55,.055,mats.trim,false);
}
// Exterior asphalt drive, tiled pedestrian approach, curbs and painted parking/road markings.
box(scene,0,-.16,29,145,.18,12,mats.asphalt,false);
box(scene,1,-.04,18,26,.16,13,mats.paving,false);
for(let i=0;i<10;i++) box(scene,-10+i*2.35,.06,18,.035,.025,12,mats.trim,false);
box(scene,0,.04,24,30,.12,.35,mats.trim,false);
for(let i=0;i<7;i++) box(scene,-14+i*4.5,-.055,29,2.2,.025,.12,mats.trim,false);
// Planters, benches, bollards and warm pathway lights.
function planter(x:number,z:number){
  box(scene,x,.28,z,2.4,.55,1.45,mats.concrete,false);
  box(scene,x,.62,z,2.15,.18,1.2,mats.wood,false);
  const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,1),mats.leaf);bush.position.set(x,.95,z);bush.scale.set(1.35,.8,.85);bush.castShadow=true;scene.add(bush);
}
function bench(x:number,z:number){
  box(scene,x,.62,z,2.1,.16,.55,mats.wood);box(scene,x,.98,z-.22,2.1,.65,.12,mats.wood);
  for(const dx of [-.78,.78]) box(scene,x+dx,.3,z,.12,.58,.12,mats.black);
}
function lamp(x:number,z:number){
  box(scene,x,1.65,z,.12,3.3,.12,mats.black,false);box(scene,x,3.35,z,.65,.12,.45,mats.trim,false);
  const glow=new THREE.PointLight(0xffe4aa,.45,8);glow.position.set(x,3.2,z);scene.add(glow);
}
for(const x of [-16,-8,16,24]) planter(x,18.2);
bench(-11,15.7);bench(13,15.7);lamp(-19,22);lamp(19,22);
// Gate pillars, sliding gate panels and school identity sign.
box(scene,0,1.5,27,18,3,.35,mats.darkBlue);
box(scene,0,3.2,27,18,.45,.65,mats.blue);
label(scene,'SMK MUHAMMADIYAH 1 KOTA SUKABUMI',0,3.5,26.6,1.1);
for(const x of [-8.7,8.7]){
  box(scene,x,1.5,27,.65,3.3,.9,mats.concrete);
  box(scene,x,3.25,27,.85,.25,1.1,mats.blue);
}
for(const x of [-7.5,-6.5,-5.5,-4.5,-3.5,-2.5,2.5,3.5,4.5,5.5,6.5,7.5]) box(scene,x,1.25,27,.08,2.45,.18,mats.trim,false);


// FASE 5 — Interior tematik semi-realistis: furnitur, perangkat, pencahayaan, dan signage.
const interior = {
  metal: new THREE.MeshStandardMaterial({color:0x52636a,metalness:.62,roughness:.42}),
  screen: new THREE.MeshStandardMaterial({color:0x152a35,emissive:0x102b38,emissiveIntensity:.45,roughness:.3}),
  paper: new THREE.MeshStandardMaterial({color:0xf0eee2,roughness:.9}),
  board: new THREE.MeshStandardMaterial({color:0x174d4b,roughness:.8}),
  cabinet: new THREE.MeshStandardMaterial({color:0xb6c2bd,roughness:.75}),
  seat: new THREE.MeshStandardMaterial({color:0x315c78,roughness:.85}),
  ceramic: new THREE.MeshStandardMaterial({color:0xe7e8df,roughness:.35}),
  warm: new THREE.MeshStandardMaterial({color:0xe6c78e,roughness:.7})
};
function detailDesk(parent:THREE.Group,x:number,y:number,z:number,w=1.25){
  box(parent,x,y+.76,z,w,.12,.68,mats.wood); for(const dx of [-w*.42,w*.42]) for(const dz of [-.23,.23]) box(parent,x+dx,y+.37,z+dz,.07,.72,.07,interior.metal);
  box(parent,x,y+.38,z+.62,.72,.72,.09,mats.wood);
}
function chair(parent:THREE.Group,x:number,y:number,z:number){
  box(parent,x,y+.48,z,.55,.1,.52,interior.seat);box(parent,x,y+.83,z+.22,.55,.72,.1,interior.seat);
  for(const dx of [-.2,.2])for(const dz of [-.18,.18])box(parent,x+dx,y+.22,z+dz,.055,.45,.055,interior.metal);
}
function pc(parent:THREE.Group,x:number,y:number,z:number){
  box(parent,x,y+1.12,z,.72,.5,.075,interior.metal);box(parent,x,y+1.12,z-.045,.63,.4,.035,interior.screen);
  box(parent,x,y+.84,z-.02,.12,.08,.12,interior.metal);box(parent,x,y+.79,z-.02,.42,.035,.24,interior.metal);
  box(parent,x,y+.79,z+.27,.42,.025,.14,mats.black);
}
function whiteboard(parent:THREE.Group,x:number,y:number,z:number,w=3){
  box(parent,x,y+1.75,z,w,1.25,.10,interior.metal);box(parent,x,y+1.75,z-.065,w-.12,1.12,.035,interior.paper);
  box(parent,x,y+1.08,z-.11,w,.06,.18,interior.metal);
}
function shelf(parent:THREE.Group,x:number,y:number,z:number,w=1.5){
  box(parent,x,y+1.15,z,w,2.3,.42,interior.cabinet);
  for(const h of [.55,1.1,1.65]){box(parent,x,y+h,z-.24,w,.055,.46,interior.metal);for(let i=0;i<5;i++)box(parent,x-w*.42+i*w*.2,y+h+.16,z-.25,.13,.28,.24,[mats.blue,mats.wood,interior.seat][i%3]);}
}
function serverCabinet(parent:THREE.Group,x:number,y:number,z:number){
  box(parent,x,y+1.12,z,.9,2.24,.85,interior.metal);box(parent,x,y+1.12,z-.44,.78,2.08,.035,mats.black);
  for(let i=0;i<6;i++){const yy=y+.32+i*.31;box(parent,x,yy,z-.47,.64,.19,.035,mats.darkBlue);for(let j=0;j<3;j++)box(parent,x-.23+j*.22,yy,z-.495,.045,.045,.025,interior.warm);}
}
function roomLight(x:number,y:number,z:number){const l=new THREE.PointLight(0xffe7bd,.48,8);l.position.set(x,y,z);scene.add(l);}
// Lantai 1: masjid, lobby, dan area administrasi.
const f1=floors[0];
for(const x of [-13.5,-11,-8.5]){box(f1,x,.16,3.2,1.1,.08,1.7,interior.warm,false);}
for(const x of [9.2,11.5,13.8]){detailDesk(f1,x,0,2.1,1.35);pc(f1,x,0,1.95);chair(f1,x,0,3.15);}
box(f1,11,.55,5.6,4,.9,.12,interior.cabinet);label(f1,'PELAYANAN TATA USAHA',11,1.5,5.4,.62);
roomLight(4,2.8,3);roomLight(11,2.8,3);
// Lantai 2: kelas, ruang pimpinan, guru, OSIS/UKS, dan perpustakaan.
const f2=floors[1], y2=4.1;
for(const cx of [-17,-5.5,-1,5,9.5,14,18.5,24,28.5,33,39,49,54,59]){
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){const x=cx-.8+col*1.6,z=-.55+row*1.65;detailDesk(f2,x,y2,z,.95);chair(f2,x,y2,z+.65);}
  whiteboard(f2,cx,y2,.0,2.4);roomLight(cx,y2+2.6,0);
}
// Ruang kepala sekolah and wakil: meja pimpinan, kursi tamu, lemari arsip.
for(const cx of [-5.5,-1]){detailDesk(f2,cx,y2,-.65,1.8);chair(f2,cx,y2,.25);for(const dx of [-1.05,1.05])chair(f2,cx+dx,y2,1.0);shelf(f2,cx+1.35,y2,-1.7,.65);}
// Perpustakaan: rak buku dan meja baca.
for(const x of [47.4,49.2,51])shelf(f2,x,y2,-1.1,1.0);
for(const x of [47.8,50.2]){detailDesk(f2,x,y2,1.0,1.5);chair(f2,x,y2,1.75);}
// Ruang guru: meja kerja berderet dan komputer administrasi.
for(const x of [37.5,39.2,40.9]){detailDesk(f2,x,y2,-.4,1.3);pc(f2,x,y2,-.5);chair(f2,x,y2,.55);}
// OSIS/UKS: meja rapat, lemari P3K dan ranjang pemeriksaan sederhana.
for(const x of [-13.7,-12.0]){detailDesk(f2,x,y2,.3,1.0);chair(f2,x,y2,1.0);}
box(f2,-13,y2+.42,-1.4,1.25,.82,.58,interior.ceramic);box(f2,-13,y2+.9,-1.4,1.3,.12,.65,interior.paper);
// Lantai 3: lima laboratorium, bahasa, server dan gudang.
const f3=floors[2], y3=8.2;
// Lab AKL, AKC, MPLB, TJKT, PPLG and language lab.
const labs=[{x:0,z:0,n:'AKL'},{x:12,z:5.3,n:'AKC'},{x:12,z:10,n:'MPLB'},{x:18,z:5.3,n:'TJKT'},{x:18,z:10,n:'PPLG'},{x:-12,z:0,n:'BAHASA'}];
for(const lab of labs){
  const cols=lab.n==='BAHASA'?3:2, rows=2;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const xx=lab.x+(c-(cols-1)/2)*1.45,zz=lab.z+(r-.5)*1.65;
    detailDesk(f3,xx,y3,zz,1.0);chair(f3,xx,y3,zz+.7);
    if(lab.n!=='AKC' && lab.n!=='MPLB')pc(f3,xx,y3,zz-.05);
  }
  whiteboard(f3,lab.x,y3,lab.z-1.55,2.8);roomLight(lab.x,y3+2.5,lab.z);
}
// AKC has clinical practice beds, screens and basic training furniture.
for(const x of [10.6,13.3]){box(f3,x,y3+.48,6.35,1.55,.18,.72,interior.ceramic);box(f3,x,y3+.82,6.35,1.55,.48,.08,interior.paper);box(f3,x,y3+.22,6.35,.08,.42,.08,interior.metal);}
// MPLB: front-office service counter and filing cabinets.
box(f3,12,y3+.58,11.35,3.2,1.05,.55,mats.wood);for(const x of [10.8,12,13.2])box(f3,x,y3+1.3,11.35,.08,.65,.08,interior.metal);
shelf(f3,14.1,y3,10.2,.55);
// TJKT: networking practice bench, switches, router models and server racks.
for(const x of [16.4,18,19.6]){box(f3,x,y3+.88,6.85,1.35,.12,.68,mats.wood);box(f3,x,y3+1.04,6.57,.72,.12,.32,interior.metal);for(let i=0;i<5;i++)box(f3,x-.28+i*.14,y3+1.13,6.38,.055,.035,.04,interior.warm);}
for(const x of [20.1,21.2])serverCabinet(f3,x,y3,4.0);
// PPLG: workstation screens, keyboard benches and a display panel.
for(const x of [16.5,18,19.5]){pc(f3,x,y3,10.05);}
// Lab bahasa: headset stations and teacher console.
for(const x of [-13.5,-12,-10.5]){box(f3,x,y3+.95,-.1,.5,.08,.35,interior.metal);box(f3,x,y3+1.2,-.22,.08,.45,.08,mats.black);}
// Server room and adjacent warehouse.
for(const x of [26.2,27.5,28.8,30.1])serverCabinet(f3,x,y3,-.45);
for(let i=0;i<4;i++){box(f3,21.2,y3+.6,-1.2+i*.85,1.15,1.0,.72,mats.wood);box(f3,21.2,y3+1.15,-1.2+i*.85,1.18,.08,.75,mats.darkBlue);}
label(f3,'AREA PRAKTIK JARINGAN',18,y3+2.3,7.3,.66);

// FASE 6 — avatar 3D semi-realistis terinspirasi foto pengguna.
// Model procedural ini sudah berupa geometri 3D; dapat diganti GLB rigged khusus pada fase aset karakter.
const player=new THREE.Group();scene.add(player);player.position.set(3,0,20);
const avatarRig=new THREE.Group();player.add(avatarRig);
const skin=new THREE.MeshStandardMaterial({color:0xc98f70,roughness:.78});
const hairMat=new THREE.MeshStandardMaterial({color:0x10151a,roughness:.48});
const shirtMat=new THREE.MeshStandardMaterial({color:0x101317,roughness:.88});
const pantsMat=new THREE.MeshStandardMaterial({color:0x202329,roughness:.92});
const shoeMat=new THREE.MeshStandardMaterial({color:0xe8e9e6,roughness:.72});
const soleMat=new THREE.MeshStandardMaterial({color:0x777d80,roughness:.85});
function avatarPart(parent:THREE.Object3D,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
// Torso, neck, head and swept-back fade hairstyle.
avatarPart(avatarRig,new THREE.CapsuleGeometry(.39,.72,6,12),shirtMat,0,1.12,0);
avatarPart(avatarRig,new THREE.CylinderGeometry(.13,.14,.2,12),skin,0,1.67,0);
const avatarHead=avatarPart(avatarRig,new THREE.SphereGeometry(.29,24,18),skin,0,1.91,0);avatarHead.scale.set(.91,1.08,.91);
const hairCap=avatarPart(avatarRig,new THREE.SphereGeometry(.30,24,16,0,Math.PI*2,0,Math.PI*.57),hairMat,0,2.04,-.015);hairCap.scale.set(1.03,.88,1.08);
avatarPart(avatarRig,new THREE.BoxGeometry(.42,.12,.30),hairMat,0,2.12,-.08);
// Ears and simple facial details facing local -Z.
for(const side of [-1,1]){
 avatarPart(avatarRig,new THREE.SphereGeometry(.075,12,10),skin,side*.285,1.91,0);
 avatarPart(avatarRig,new THREE.SphereGeometry(.027,10,8),hairMat,side*.105,1.96,-.255);
 avatarPart(avatarRig,new THREE.SphereGeometry(.018,8,8),new THREE.MeshStandardMaterial({color:0x30221d}),side*.105,1.96,-.278);
}
avatarPart(avatarRig,new THREE.BoxGeometry(.09,.035,.025),skin,0,1.84,-.273);
// Arms and legs are pivoted for a basic walk/run cycle.
const leftArm=new THREE.Group(),rightArm=new THREE.Group(),leftLeg=new THREE.Group(),rightLeg=new THREE.Group();
leftArm.position.set(-.43,1.43,0);rightArm.position.set(.43,1.43,0);leftLeg.position.set(-.19,.72,0);rightLeg.position.set(.19,.72,0);
avatarRig.add(leftArm,rightArm,leftLeg,rightLeg);
for(const [g,side] of [[leftArm,-1],[rightArm,1]] as [THREE.Group,number][]){
 avatarPart(g,new THREE.CapsuleGeometry(.115,.53,4,10),shirtMat,0,-.32,0);
 avatarPart(g,new THREE.SphereGeometry(.105,12,10),skin,0,-.69,-.005);
}
for(const g of [leftLeg,rightLeg]){
 avatarPart(g,new THREE.CapsuleGeometry(.145,.57,5,10),pantsMat,0,-.32,0);
 avatarPart(g,new THREE.BoxGeometry(.30,.15,.48),shoeMat,0,-.72,-.10);
 avatarPart(g,new THREE.BoxGeometry(.31,.045,.49),soleMat,0,-.80,-.10);
}
// Cargo-pocket accents and a black wristwatch.
for(const side of [-1,1]){const pocket=avatarPart(avatarRig,new THREE.BoxGeometry(.13,.22,.045),pantsMat,side*.22,.47,-.16);pocket.rotation.z=side*-.05;}
const watch=avatarPart(rightArm,new THREE.CylinderGeometry(.075,.075,.045,16),hairMat,0,-.60,-.09);watch.rotation.x=Math.PI/2;
let jumpVelocity=0,isGrounded=true,punchUntil=0;
const cameraTarget=new THREE.Vector3();
let yaw=0,pitch=-.12,thirdPerson=true,focusedFloor=1,locked=false;
const keys=new Set<string>();
const touchLook={active:false,x:0,y:0};
const floorLabel=document.querySelector('#floorLabel') as HTMLElement;
const prompt=document.querySelector('#prompt') as HTMLElement;
const onlineStatus=document.querySelector('#onlineStatus') as HTMLElement;
if (isCloudConfigured()) { onlineStatus.textContent = `CLOUD · ${getPlayerName()}`; }
else { onlineStatus.textContent = 'MODE LOKAL · API BELUM DIATUR'; }
const camButton=document.querySelector('#cameraButton') as HTMLButtonElement;
function setFocus(n:number){focusedFloor=n;floorLabel.textContent=`LANTAI ${n}`;floors.forEach((f,i)=>{f.visible=true;f.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material as THREE.Material;if('transparent' in m && m.transparent)m.opacity=(i===n-1?1:.20);}})});player.position.y=(n-1)*4.1;}
setFocus(1);
function toggleCamera(){thirdPerson=!thirdPerson;camButton.textContent=`Kamera: ${thirdPerson?'Orang Ketiga':'Orang Pertama'}`;}
camButton.addEventListener('click',toggleCamera);
addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyC')toggleCamera();if(e.code==='Digit1')setFocus(1);if(e.code==='Digit2')setFocus(2);if(e.code==='Digit3')setFocus(3);if(e.code==='KeyE')interact();if(e.code==='Space'&&isGrounded){jumpVelocity=7.2;isGrounded=false;}});
addEventListener('keyup',e=>keys.delete(e.code));
function bindHold(id:string,code:string){const el=document.getElementById(id);if(!el)return;const down=(e:Event)=>{e.preventDefault();keys.add(code);};const up=(e:Event)=>{e.preventDefault();keys.delete(code);};el.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,up));}
bindHold('moveForward','KeyW');bindHold('moveBack','KeyS');bindHold('moveLeft','KeyA');bindHold('moveRight','KeyD');bindHold('runButton','ShiftLeft');
document.getElementById('jumpButton')?.addEventListener('pointerdown',e=>{e.preventDefault();if(isGrounded){jumpVelocity=7.2;isGrounded=false;}});
document.getElementById('interactButton')?.addEventListener('pointerdown',e=>{e.preventDefault();interact();});
document.getElementById('attackButton')?.addEventListener('pointerdown',e=>{e.preventDefault();punchUntil=elapsed+.38;});
renderer.domElement.addEventListener('touchstart',e=>{if(e.touches.length){touchLook.active=true;touchLook.x=e.touches[0].clientX;touchLook.y=e.touches[0].clientY;}},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!touchLook.active||!e.touches.length)return;const t=e.touches[0],dx=t.clientX-touchLook.x,dy=t.clientY-touchLook.y;yaw-=dx*.006;pitch=THREE.MathUtils.clamp(pitch-dy*.004,-.8,.55);touchLook.x=t.clientX;touchLook.y=t.clientY;},{passive:true});
renderer.domElement.addEventListener('touchend',()=>touchLook.active=false,{passive:true});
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
let lastHeartbeat=0;
let lastOnlineRead=0;
function animate(){
 requestAnimationFrame(animate);
 elapsed+=0.016;
 if (isCloudConfigured() && elapsed-lastHeartbeat>12) {
   lastHeartbeat=elapsed;
   sendPresence({x:player.position.x,z:player.position.z,floor:focusedFloor,level:1,xp:0});
 }
 if (isCloudConfigured() && elapsed-lastOnlineRead>30) {
   lastOnlineRead=elapsed;
   readOnlineCount(count => { onlineStatus.textContent = `ONLINE · ${count} pemain`; });
 }
 schoolNpcs.forEach(npc=>{npc.mesh.position.x=npc.x+Math.sin(elapsed*.45+npc.p)*.55;npc.mesh.position.z=npc.z+Math.cos(elapsed*.35+npc.p)*.35;npc.mesh.rotation.y=Math.sin(elapsed*.45+npc.p)*.5;});
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const move=new THREE.Vector3();
 if(keys.has('KeyW'))move.add(forward);if(keys.has('KeyS'))move.sub(forward);if(keys.has('KeyD'))move.add(right);if(keys.has('KeyA'))move.sub(right);
 const running=keys.has('ShiftLeft')||keys.has('ShiftRight');
 if(move.lengthSq()>0){move.normalize().multiplyScalar((running?7.2:3.8)*.016);player.position.add(move);player.rotation.y=Math.atan2(-move.x,-move.z);}
 if(!isGrounded){player.position.y+=jumpVelocity*.016;jumpVelocity-=18*.016;if(player.position.y<=0){player.position.y=0;jumpVelocity=0;isGrounded=true;}}
 const moving=move.lengthSq()>0;
 const swing=moving?Math.sin(elapsed*(running?13:8))*.62:0;
 leftLeg.rotation.x=swing;rightLeg.rotation.x=-swing;leftArm.rotation.x=-swing*.72;rightArm.rotation.x=swing*.72;
 if(elapsed<punchUntil){rightArm.rotation.x=-1.65;rightArm.rotation.z=-.28;}else{rightArm.rotation.z=0;}
 avatarRig.position.y=player.position.y+(moving?Math.abs(Math.sin(elapsed*(running?13:8)))*.035:0);
 player.position.x=THREE.MathUtils.clamp(player.position.x,-34,65);player.position.z=THREE.MathUtils.clamp(player.position.z,-20,30);
 const eye=player.position.clone().add(new THREE.Vector3(0,thirdPerson?2.5:1.62,0));
 if(thirdPerson){const offset=new THREE.Vector3(Math.sin(yaw)*7,3.2,Math.cos(yaw)*7);camera.position.lerp(eye.clone().add(offset),.13);camera.lookAt(eye.clone().add(new THREE.Vector3(0,-.25,0)));}
 else{camera.position.copy(eye);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
setTimeout(()=>document.querySelector('#loading')?.classList.add('hidden'),900);
