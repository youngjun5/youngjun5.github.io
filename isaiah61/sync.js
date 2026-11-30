// Rebase only this client's changed fields onto the latest accepted document.
// Distinct fields and independently added records survive concurrent saves.
const CueSync=(()=>{
 const clone=v=>v===undefined?undefined:structuredClone(v);
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const keyed=a=>Array.isArray(a)&&a.every(x=>object(x)&&typeof x.id==='string');
 function merge(base,local,remote){
  let conflicts=0;
  function visit(b,l,r,key=''){
   if(equal(l,b))return clone(r);
   if(equal(r,b)||equal(l,r))return clone(l);
   if(key==='_revision')return r;
   if(key==='u')return Math.max(l||0,r||0);
   if(key==='calls'&&Array.isArray(l)&&Array.isArray(r)){
    const entries=new Map([...r,...l].map(x=>[x.id||JSON.stringify(x),clone(x)]));return [...entries.values()].slice(-120);
   }
   if(keyed(l)&&keyed(r)&&(b===undefined||keyed(b))){
    const bm=new Map((b||[]).map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x]));
    const ids=new Set([...r.map(x=>x.id),...l.map(x=>x.id)]),out=[];
    for(const id of ids){
     // A deletion beats a concurrent edit, avoiding accidental resurrection.
     if(bm.has(id)&&(!lm.has(id)||!rm.has(id)))continue;
     out.push(visit(bm.get(id),lm.get(id),rm.get(id)));
    }
    return out.filter(Boolean);
   }
   if(object(l)&&object(r)&&(b===undefined||object(b))){
    const out={};
    for(const k of new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)])){
     if(['__proto__','constructor','prototype'].includes(k))continue;
     const value=visit(b?.[k],l[k],r[k],k);if(value!==undefined)out[k]=value;
    }
    return out;
   }
   // The write being accepted last wins only on the same changed field.
   conflicts++;return clone(l);
  }
  return {doc:visit(base,local,remote),conflicts};
 }
 return {merge};
})();
