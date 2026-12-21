/* divide un modello "set" (più piante in fila) nelle singole piante */
function splitModel(name,gap){const parts=partsOf(name);if(!parts.length)return[];const out=[];
 for(const pt of parts){let g=pt.geo;if(!g.index){const a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(i);g.setIndex(a)}const pos=g.attributes.position,n=pos.count;
  const key=new Map(),wid=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(pos.getX(i)*1e4)+','+Math.round(pos.getY(i)*1e4)+','+Math.round(pos.getZ(i)*1e4);if(!key.has(k))key.set(k,i);wid[i]=key.get(k)}
  const idx=Array.from(g.index.array);const par=new Int32Array(n).map((_,i)=>i);const f=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
  for(let i=0;i<idx.length;i+=3){const a=f(wid[idx[i]]),b=f(wid[idx[i+1]]);par[b]=a;const c=f(wid[idx[i+2]]);par[c]=f(a)}
  const comp=new Map();for(let i=0;i<idx.length;i+=3){const r=f(wid[idx[i]]);if(!comp.has(r))comp.set(r,[]);comp.get(r).push(i)}
  // raggruppa i pezzi per posizione x (ogni pianta è una colonna)
  const cs=[...comp.values()].map(tris=>{let mn=1e9,mx=-1e9,cz=0;for(const t of tris)for(let k=0;k<3;k++){const x=pos.getX(idx[t+k]);mn=Math.min(mn,x);mx=Math.max(mx,x)}return{tris,mn,mx,c:(mn+mx)/2}}).sort((a,b)=>a.c-b.c);
  const groups=[];for(const c of cs){const gg=groups[groups.length-1];if(gg&&c.mn<gg.mx+(gap||.02))gg.list.push(c),gg.mx=Math.max(gg.mx,c.mx);else groups.push({list:[c],mn:c.mn,mx:c.mx})}
  for(const gr of groups){const ix=[];for(const c of gr.list)for(const t of c.tris)ix.push(idx[t],idx[t+1],idx[t+2]);const ng=g.clone();ng.setIndex(ix);const nn=ng.toNonIndexed();nn.computeBoundingBox();const bb=nn.boundingBox;const cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
   const ng2=nn.clone();ng2.translate(-cx,-bb.min.y,-cz);ng2.computeBoundingBox();out.push({geo:ng2,mat:pt.mat,size:ng2.boundingBox.getSize(new THREE.Vector3())})}}
 return out}
