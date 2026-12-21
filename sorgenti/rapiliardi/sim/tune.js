// prova di numeri diversi senza toccare core.js: si sovrascrive RAC dopo il caricamento
global.window={};global.localStorage={getItem:()=>null,setItem:()=>{}};
require('../game/core.js');const RAC=window.RAC;
const T=JSON.parse(process.argv[2]||'{}');
if(T.ZV)RAC.ZV=T.ZV;if(T.ZH)RAC.ZH=T.ZH;
if(T.UPG)for(const id in T.UPG)Object.assign(RAC.UPG.find(u=>u.id===id),T.UPG[id]);
if(T.TOOLS)for(const id in T.TOOLS)Object.assign(RAC.TOOLS.find(u=>u.id===id),T.TOOLS[id]);
if(T.tmul)RAC.toolLvCost=(t,l)=>t.c*Math.pow(T.tmul,l-1);
if(T.PF)RAC.PF=T.PF;if(T.VF)RAC.VF=T.VF;module.exports=RAC;
