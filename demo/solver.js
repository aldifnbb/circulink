"use strict";
// Untuk delapan lot, enumerasi seluruh subset cukup kecil untuk peramban.
function eligible(rows,q){
  return rows.filter(r=>r.bukti && r.mutu_persen-r.margin_poin>=q);
}
function plan(rows,demand,rate,key='harga_rp_kg'){
  let kg=demand,km=0,material=0,items=[];
  for (const row of [...rows].sort((a,b)=>a[key]-b[key]||a.id.localeCompare(b.id))){
    if(kg===0)break;
    const x=Math.min(row.stok_kg,kg);
    items.push({...row,x});
    km+=row.km_pp;
    material+=x*row.harga_rp_kg;
    kg-=x;
  }
  return kg?null:{items,km,material,total:material+km*rate,angkut:km*rate};
}
function optimize(rows,demand,rate,eps){
  if(demand<1)return null;
  const opts=[];
  for(let mask=1;mask<2**rows.length;mask++){
    const candidate=plan(rows.filter((_,i)=>mask&(1<<i)),demand,rate);
    if(candidate)opts.push(candidate);
  }
  if(!opts.length)return null;
  const min=Math.min(...opts.map(x=>x.total));
  const cap=Math.floor(min*(100+eps)/100);
  return {...opts.filter(x=>x.total<=cap).sort((a,b)=>a.km-b.km||a.total-b.total)[0],min,cap};
}
function reconcile(rows,p,q,rate,eps,events){
  if(events.length!==p.items.length||new Set(events.map(e=>e.id)).size!==events.length)throw Error('Data penerimaan belum lengkap atau ID ganda.');
  const records=events.map(({id,w,g})=>{
    const r=p.items.find(v=>v.id===id);
    if(!r||!Number.isInteger(w)||w<0||w>r.x||!Number.isFinite(g)||g<0||g>100)throw Error('Periksa berat dan mutu.');
    return {id,pesan:r.x,timbang:w,mutu:g,terima:g>=q?w:0,tahan:g<q?w:0,selisih:r.x-w};
  });
  const sum=key=>records.reduce((a,b)=>a+b[key],0);
  const gap=sum('pesan')-sum('terima');
  const spare=eligible(rows,q).filter(r=>!records.some(z=>z.id===r.id));
  return {records,accepted:sum('terima'),held:sum('tahan'),missing:sum('selisih'),gap,extra:gap?optimize(spare,gap,rate,eps):null};
}
if(typeof module!=="undefined")module.exports={eligible,plan,optimize,reconcile};
