import createChronos from '../src/engine/chronos.js';
import { START, asCode, type Bot } from '../src/bot';
import { playPoints } from '../src/runner';
const e = await createChronos();const S=(o:object):Bot=>({kind:'settings',settings:{...START,...o}});
for(const [n,b] of [['start',S({})],['push',S({push:4})],['patient',S({distance:3,push:2,hold_place:true})]] as [string,Bot][])for(const seed of [17,3,42,99]){
 const t=performance.now();const base=await playPoints(e,seed,b);const f=async(a:number,z:number)=>await playPoints(e,seed,b,{out:[1,a,z]})-base;
 const w:number[]=[];for(let a=0;a<600;a+=10)w.push(await f(a,a+10));
 const best=w.indexOf(Math.max(...w)),ms=performance.now()-t;
 let ref={a:0,z:0,g:-1e9};for(let a=Math.max(0,best*10-10);a<=best*10+15;a++)for(const l of [1,2,3,5,8,12,16,20,30]){const g=await f(a,a+l);if(g>ref.g)ref={a,z:a+l,g};}
 let one={a:0,g:-1e9};for(let a=0;a<600;a++){const g=await f(a,a+1);if(g>one.g)one={a,g};}
 const riv:string[]=[];for(let s=2;s<=6;s++)riv.push((await playPoints(e,seed,b,{out:[s,0,600]})-base).toFixed(0));
 console.log(n,seed,'base',base.toFixed(0),'10-step best',best*10,Math.max(...w).toFixed(0),'worst',Math.min(...w).toFixed(0),'sum',w.reduce((x,y)=>x+y,0).toFixed(0),'| refined',ref.a,ref.z,ref.g.toFixed(0),'| one step',one.a,one.g.toFixed(0),'| without rivals',riv.join(' '),Math.round(ms),Math.round(performance.now()-t)+'ms');
 if(seed===17&&n==='start')console.log(w.map(x=>Math.round(x)).join(' '));}
