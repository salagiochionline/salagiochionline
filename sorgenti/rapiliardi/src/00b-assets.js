/* ===================== RISORSE (Poly Haven, CC0) ===================== */
const ASSET={},PT={};
const MODELS=['barrel_03','celandine_01','compost_bags','dandelion_01','fern_02','garden_gnome','grass_bermuda_01','grass_medium_01','grass_medium_02','namaqualand_boulder_02','namaqualand_boulder_04','namaqualand_cliff_01','nettle_plant','rusted_spade_01','shrub_04','sweet_potato','tree_stump_01','watering_can_metal_01','weed_plant_02','wicker_basket_01','wooden_bucket_01','wooden_crate_01','wooden_crate_02'];
const PTEX=['brown_leather','rusty_metal_02','rough_wood','wood_table_worn','farm_soil','rocky_terrain_02','dry_ground_rocks','red_sand','forest_ground_04','plastered_wall','clay_roof_tiles','brown_planks_05','old_stone_wall','bark_brown_02'];
let ENVTEX=null,SKYTEX=null;
async function loadAssets(onProg){const gl=new GLTFLoader(),tl=new THREE.TextureLoader();let done=0;const tot=MODELS.length+PTEX.length*3+2;const tick=()=>{done++;onProg&&onProg(done/tot)};
 const jobs=[];
 for(const m of MODELS)jobs.push(gl.loadAsync('assets/'+m+'.glb').then(g=>{ASSET[m]=g.scene;g.scene.updateMatrixWorld(true);tick()}).catch(e=>{console.warn('modello',m,e);tick()}));
 for(const t of PTEX)for(const k of['diff','nor','arm'])jobs.push(tl.loadAsync(`assets/tex/${t}_${k}.webp`).then(x=>{x.wrapS=x.wrapT=THREE.RepeatWrapping;x.colorSpace=k==='diff'?THREE.SRGBColorSpace:THREE.NoColorSpace;x.anisotropy=8;(PT[t]=PT[t]||{})[k]=x;tick()}).catch(()=>tick()));
 jobs.push(new RGBELoader().loadAsync('assets/cielo.hdr').then(h=>{h.mapping=THREE.EquirectangularReflectionMapping;ENVTEX=h;tick()}).catch(()=>tick()));
 jobs.push(tl.loadAsync('assets/cielo.jpg').then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;SKYTEX=t;tick()}).catch(()=>tick()));
 await Promise.all(jobs)}
/* pezzi di un modello: geometria già messa nella posizione del modello + materiale */
function partsOf(name){const s=ASSET[name];if(!s)return[];const out=[];s.traverse(o=>{if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);out.push({geo:g,mat:o.material})}});return out}
function modelClone(name){const s=ASSET[name];if(!s)return new THREE.Group();const c=s.clone(true);c.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return c}
/* tante copie dello stesso modello: un InstancedMesh per pezzo. list = [{x,y,z,ry,s,sy}] */
function instAsset(name,list,opt){opt=opt||{};const parts=partsOf(name),out=[];if(!parts.length||!list.length)return out;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
 for(const pt of parts){let mat=pt.mat;if(opt.tint){mat=mat.clone();mat.color=new THREE.Color(opt.tint)}if(opt.mat)mat=opt.mat(mat);const im=new THREE.InstancedMesh(pt.geo,mat,list.length);
  list.forEach((o,i)=>{e.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(e);s.set(o.s*(o.sx||1),o.s*(o.sy||1),o.s*(o.sz||1));p.set(o.x,o.y,o.z);m4.compose(p,q,s);im.setMatrixAt(i,m4)});
  im.castShadow=opt.cast!==false;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);out.push(im)}return out}
