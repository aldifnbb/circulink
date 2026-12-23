const {eligible,plan,optimize,reconcile}=require('./demo/solver.js');
const rows=require('./demo/data.js'), fs=require('fs'), assert=require('node:assert/strict');
const tests=JSON.parse(fs.readFileSync(__dirname+'/hasil/kasus_web.json'));
assert.equal(tests.length,252);
for(const v of tests){
 const ok=eligible(rows,+v.mutu_min),p=optimize(ok,+v.target_kg,+v.tarif,+v.toleransi_pct);
 assert.equal(!!p,v.status==='layak');
 if(p){
 assert.equal(p.total,+v.rekomendasi_rp);assert.equal(p.km,+v.rekomendasi_km);
 assert.equal(p.min,+v.min_rp);assert.equal(plan(ok,+v.target_kg,+v.tarif).total,+v.harga_dulu_rp);
 }}
const plan1=optimize(eligible(rows,95),1000,5000,0);
const samples=JSON.parse(fs.readFileSync(__dirname+'/hasil/paspor.json'));
assert.equal(samples.riwayat.length,4);
for(const z of samples.riwayat){
 const res=reconcile(rows,plan1,95,5000,0,Object.entries(z.catatan).map(([id,o])=>({id,w:o.timbang,g:o.mutu})));
 assert.equal(res.gap,z.kekurangan);assert.equal(res.accepted,z.diterima);assert.equal(res.extra?.total,z.pengganti?.total)
}
console.log('JavaScript vs MILP Python:',tests.length,'skenario cocok (status, biaya dan jarak untuk rencana layak). Empat rekonsiliasi cocok.');
