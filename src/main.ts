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
const building = new THREE.Group(); scene.add(building);
const floors: THREE.Group[] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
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
  box(parent,r.x-r.w/2+t/2,y+h/2,r.z,t,h,r.d,mats.wall);
  box(parent,r.x+r.w/2-t/2,y+h/2,r.z,t,h,r.d,mats.wall);
  box(parent,r.x,y+h/2,r.z-r.d/2+t/2,r.w,h,t,mats.wall);
  box(parent,r.x,y+h/2,r.z+r.d/2-t/2,r.w*.34,h,t,mats.wall);
  box(parent,r.x-r.w*.33,y+h/2,r.z+r.d/2-t/2,r.w*.34,h,t,mats.wall);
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
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.35,1),mats.green);crown.position.y=2.8;crown.castShadow=true;g.add(crown);
}
function buildFloor1(){
 const g=floors[0], y=0;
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
 classroomFurniture(g,5,y,0,2,2);classroomFurniture(g,14,y,0,2,2);classroomFurniture(g,49,y,0,2,2);
}
function buildFloor3(){
 const g=floors[2], y=8.2;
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
 for(const x of [12,18]){classroomFurniture(g,x,y,5.3,2,2);classroomFurniture(g,x,y,10,2,2)}
 for(let i=0;i<4;i++){box(g,27.2,y+.55,-.9+i*.9,.65,.9,.65,mats.black);box(g,27.2,y+1.05,-.9+i*.9,.58,.07,.58,mats.blue)}
}
buildFloor1();buildFloor2();buildFloor3();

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
