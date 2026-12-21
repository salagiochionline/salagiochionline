import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from './BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js';
import {EffectComposer} from './jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './jsm/postprocessing/UnrealBloomPass.js';
import {BokehPass} from './jsm/postprocessing/BokehPass.js';
import {OutputPass} from './jsm/postprocessing/OutputPass.js';
import {ShaderPass} from './jsm/postprocessing/ShaderPass.js';
import {GTAOPass} from './jsm/postprocessing/GTAOPass.js';
import {Sky} from './jsm/objects/Sky.js';
import {GLTFLoader} from './jsm/loaders/GLTFLoader.js';
import {RGBELoader} from './jsm/loaders/RGBELoader.js';
import {MarchingCubes} from './jsm/objects/MarchingCubes.js';
/* ===================== RAPILIARDI 3D ===================== */
const U=.5;                 // lato di una casella in metri
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const TT={GRASS:0,SOIL:1,PATH:2,FENCE:3,HEDGE:4,ROCK:5,WATER:6,TREE:7,CAVE:8,GATE:9,HOUSE:10,WALL:11,SAND:12,MESA:13,STEP:14,CWALL:15,BRIDGE:16,DECO:17,STAIR:18};
const BLOCK=new Uint8Array(32);[3,4,5,6,7,9,10,11,13,15,17].forEach(t=>BLOCK[t]=1);
const PLANTABLE=new Uint8Array(32);[1,8,12].forEach(t=>PLANTABLE[t]=1);
const VEG=[null,
 {n:'Rapa',np:'Rape',leaf:'#4a9a38',leaf2:'#9ad860',bulb:'#f1e8f2',top:'#9b4fc9',shape:'tonda',lk:'lobi'},
 {n:'Ravanello',np:'Ravanelli',leaf:'#3fa03a',leaf2:'#95dd6a',bulb:'#e8344a',top:'#c41f38',shape:'tonda',lk:'ovale'},
 {n:'Barbabietola',np:'Barbabietole',leaf:'#2f7a34',leaf2:'#c0304e',bulb:'#7a1230',top:'#5a0a22',shape:'tonda',lk:'largo',vein:'#e0405a'},
 {n:'Cipolla',np:'Cipolle',leaf:'#4fa23f',leaf2:'#a2e27a',bulb:'#e0a64a',top:'#b8782a',shape:'cipolla',lk:'ovale'},
 {n:'Patata',np:'Patate',leaf:'#3a8434',leaf2:'#6fc055',bulb:'#c08a52',top:'#a06c3a',shape:'patata',lk:'largo'},
 {n:'Pastinaca',np:'Pastinache',leaf:'#4a8e3a',leaf2:'#a8dc78',bulb:'#f2e6bf',top:'#d8c48c',shape:'lunga',lk:'piuma'},
 {n:"Rapa d'oro",np:"Rape d'oro",leaf:'#4aa84e',leaf2:'#b0f080',bulb:'#ffd23f',top:'#e0a018',shape:'tonda',gold:true,lk:'lobi'},
];
for(let z=2;z<VEG.length;z++)VEG[z]=Object.assign({},VEG[1]); // un solo ortaggio: la rapa
