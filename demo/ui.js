'use strict';
const $=id=>document.getElementById(id), n=v=>Number(v).toLocaleString('id-ID'), rp=v=>'Rp'+n(v);
const colors=['#b8f284','#65d5c1','#f5c875','#80bafe','#feb19b','#d6b7ff','#90e3fb','#f9efbb'];
let rows=structuredClone(inventory),p,base,closeBy,d,q,rate,e,receipt=null,tab='planning',pending=null,dirty=false;
const sum=(arr,k)=>arr.reduce((a,v)=>a+v[k],0);
function change(which){
 tab=which;
 for(const t of ['planning','delivery']){
   $(t+'Tab').hidden=t!==which;
   $(t).setAttribute('aria-pressed',String(t===which));
 }
 $('title').textContent=which==='planning'?'Rencana pengadaan':'Pemeriksaan penerimaan';
 $('download').textContent=which==='planning'?'Unduh rencana CSV':'Unduh catatan CSV';
 $('download').disabled=which==='planning'?!p:!receipt;
}
function go(t){change(t);window.scrollTo(0,0)}
$('planning').onclick=()=>go('planning');$('delivery').onclick=()=>go('delivery');
const lot=id=>'<button class="lot" type="button" data-lot="'+id+'">'+id+'</button>';
const stat=(name,value)=>'<div><small>'+name+'</small><b>'+value+'</b></div>';
const field=(name,value)=>'<div class="two"><span>'+name+'</span><b>'+value+'</b></div>';
function status(r){
 if(!r.bukti)return ['warn','Bukti kurang'];
 if(r.mutu_persen-r.margin_poin<q)return ['warn','Di bawah mutu'];
 const target=p?.items.find(v=>v.id===r.id);
 return target?['','Dipilih · '+n(target.x)+' kg']:['neutral','Memenuhi syarat'];
}
function table(head,body){return '<table><thead><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+body.join('')+'</tbody></table>'}
function bar(label,obj,peak,c=''){
 return '<div class="bar '+c+'"><span class="key">'+label+'</span><div class="track"><div style="width:'+100*obj.total/peak+'%"></div></div><b>'+rp(obj.total)+'</b><span class="km">'+obj.km+' km</span></div>';
}
function render(){
 d=+$('qty').value;q=+$('pur').value;rate=+$('rate').value;e=+document.querySelector('[name=eps]:checked').value;
 receipt=null;dirty=false;
 const ok=eligible(rows,q),cap=sum(ok,'stok_kg');
 p=optimize(ok,d,rate,e);
 base=plan(ok,d,rate);closeBy=plan(ok,d,rate,'km_pp');
 $('delivery').disabled=!p;
 $('stock').innerHTML=table(['ID lot','Stok (kg)','Rp/kg','Jarak PP','Mutu','Margin¹','Batas bawah','Status'],rows.map(r=>{
 const [cl,st]=status(r);
 return '<tr><td>'+lot(r.id)+'</td><td>'+n(r.stok_kg)+'</td><td>'+n(r.harga_rp_kg)+'</td><td>'+r.km_pp+' km</td><td>'+r.mutu_persen+'%</td><td>'+r.margin_poin+'</td><td>'+(r.mutu_persen-r.margin_poin)+'%</td><td><span class="tag '+cl+'">'+st+'</span></td></tr>'
 }))+'<p class="muted note">¹ Margin dalam poin persentase. Setiap lot memerlukan bukti dan batas bawah mutu minimal '+q+'%. Satu perjalanan pulang-pergi (PP) per lot.</p>';
 change('planning');
 if(!p){
 $('summary').innerHTML='<div class="panel empty"><h2>Pasokan kurang '+n(d-cap)+' kg</h2><p>Hanya '+n(cap)+' kg dari '+ok.length+' lot yang memenuhi syarat untuk pesanan '+n(d)+' kg. Periksa bukti dan mutu di tabel persediaan atau sesuaikan jumlah pesanan.</p></div>';return;
 }
 const delta=base.total-p.total,peak=Math.max(p.total,base.total,closeBy.total);
 const desc=delta===0?'Setara dengan urutan harga per kg':rp(Math.abs(delta))+(delta>0?' lebih hemat':' lebih mahal')+' dari urutan harga per kg';
 $('summary').innerHTML='<section class="hero"><div class="metrics"><div><small>Estimasi biaya total</small><div class="big">'+rp(p.total)+'</div><div class="gain">'+desc+'</div></div><div class="numbers">'+stat('Pesanan',n(d)+' kg')+stat('Jarak PP',p.km+' km')+'</div></div><div class="rail">'+p.items.map((v,i)=>'<i style="flex:'+v.x+';background:'+colors[i]+'"></i>').join('')+'</div><div class="keys">'+p.items.map((v,i)=>'<span><i style="background:'+colors[i]+'"></i>'+v.id+' &nbsp; <b>'+n(v.x)+' kg</b></span>').join('')+'</div></section>'+
 '<section class="panel compare"><h2>Perbandingan strategi</h2>'+bar('CircuLink',p,peak,'isbest')+bar('Harga per kg',base,peak)+bar('Jarak terdekat',closeBy,peak)+
 '<div class="totals">'+stat('Biaya bahan',rp(p.material))+stat('Biaya angkut',rp(p.angkut))+stat('Batas biaya (+'+e+'%)',rp(p.cap))+'</div><p class="muted note">Pesanan '+n(d)+' kg dengan mutu minimal '+q+'% dan angkut '+rp(rate)+'/km. Semua strategi mengikuti syarat lot yang sama.</p>'+
 '<div class="actions"><button class="outline" id="demo">Coba selisih timbang</button><button class="primary" id="receive">Catat penerimaan</button></div></section>';
 $('receive').onclick=()=>go('delivery');
 $('demo').onclick=()=>{if(dirty||receipt){go('delivery');return}go('delivery');missExample()};
 prepareArrival();
}
function prepareArrival(){
 $('deliveryTab').innerHTML='<section class="panel"><div class="sectiontitle"><div><h2>Hasil timbang per lot</h2><p class="muted">Mutu di bawah '+q+'% menahan seluruh berat yang tiba untuk diperiksa.</p></div><button class="outline" id="miss">Contoh selisih timbang</button></div><form id="dock"><div class="scroll">'+table(['ID lot','Pesanan','Tiba (kg)','Mutu uji (%)','Diterima','Ditahan'],p.items.map((r,i)=>
 '<tr><td>'+lot(r.id)+'</td><td>'+n(r.x)+' kg</td><td><input required type="number" aria-label="Tiba '+r.id+'" id="w'+i+'" min="0" max="'+r.x+'" value="'+r.x+'"></td><td><input required type="number" aria-label="Mutu '+r.id+'" id="g'+i+'" min="0" max="100" step="0.1" value="'+r.mutu_persen+'"></td><td id="a'+i+'">—</td><td id="h'+i+'">—</td></tr>'))+'</div><div class="actions"><button class="primary">Periksa dan hitung kekurangan</button></div></form></section><div id="check" role="status"></div>';
 $('dock').oninput=()=>{dirty=true;receipt=null;$('download').disabled=true;$('check').innerHTML='';p.items.forEach((_,i)=>{$('a'+i).textContent=$('h'+i).textContent='—'})};
 $('dock').onsubmit=ev=>{ev.preventDefault();check()};
 $('miss').onclick=missExample;
}
function missExample(){
 p.items.forEach((v,i)=>{$('w'+i).value=i?v.x:Math.max(0,v.x-40);$('g'+i).value=v.mutu_persen});
 check()
}
function check(){
 const events=p.items.map((v,i)=>({id:v.id,w:+$('w'+i).value,g:+$('g'+i).value}));
 receipt=reconcile(rows,p,q,rate,e,events);dirty=true;
 $('download').disabled=false;
 const {records,accepted,held,missing,gap,extra}=receipt;
 records.forEach((v,i)=>{$('a'+i).textContent=n(v.terima)+' kg';$('h'+i).textContent=n(v.tahan)+' kg'});
 let msg=gap===0?'Seluruh pesanan diterima. Tidak ada pengadaan tambahan.':extra?
 'Usulan untuk menutup kekurangan <b>'+extra.items.map(x=>x.id+' sebanyak '+n(x.x)+' kg').join(', ')+'</b>. Estimasi tambahan <b>'+rp(extra.total)+'</b> untuk '+extra.km+' km PP.':'Stok lot cadangan tidak cukup untuk menutup seluruh kekurangan. Hubungi pemasok sebelum membuat pesanan baru.';
 $('check').innerHTML='<section class="hero result"><div class="numbers">'+stat('Diterima',n(accepted)+' kg')+stat('Ditahan',n(held)+' kg')+stat('Selisih timbang',n(missing)+' kg')+stat('Kekurangan',n(gap)+' kg')+'</div></section><section class="panel result"><h2>'+(gap?'Rencana pengganti':'Pesanan terpenuhi')+'</h2><p class="info">'+msg+'</p><p class="note">Kekurangan = berat ditahan + selisih timbang. Lot pesanan awal tidak digunakan kembali. Pengganti tetap berupa usulan sampai ditimbang.</p></section>';
}
document.addEventListener('click',ev=>{
 const key=ev.target.dataset.lot;if(!key)return;
 const r=rows.find(v=>v.id===key),target=p?.items.find(v=>v.id===key),log=receipt?.records.find(v=>v.id===key);
 $('detail').innerHTML='<div class="qr"><img src="data:image/png;base64,'+codes[key]+'" alt="QR identitas lot '+key+'"><b>'+key+'</b><div class="muted">Kode simulasi tetap, hanya memuat identitas lot.</div></div>'+
 field('Material','Botol PET bening')+field('Pemasok simulasi','Unit '+key.slice(-2))+field('Bukti lot',r.bukti?'Lengkap (simulasi)':'Belum lengkap')+field('Batas bawah mutu',(r.mutu_persen-r.margin_poin)+'%')+field('Stok awal',n(r.stok_kg)+' kg')+field('Dipesan',n(target?.x||0)+' kg')+field('Belum dialokasikan',n(r.stok_kg-(target?.x||0))+' kg')+
 (log?field('Tiba / mutu uji',n(log.timbang)+' kg / '+n(log.mutu)+'%')+field('Diterima / ditahan',n(log.terima)+' kg / '+n(log.tahan)+' kg')+field('Selisih timbang',n(log.selisih)+' kg'):'<p class="note">Belum ada hasil penerimaan untuk lot ini.</p>')+'<p class="note">Identitas ini tidak menyatakan sertifikasi atau bukti daur ulang.</p>';
 $('passport').showModal()
});
$('close').onclick=()=>$('passport').close();
function ask(fn){if(!dirty){fn();return}pending=fn;$('confirm').showModal()}
$('keep').onclick=()=>$('confirm').close();$('restart').onclick=()=>{$('confirm').close();pending()};
$('params').onsubmit=ev=>{ev.preventDefault();ask(()=>{render();if(innerWidth<=720)$('summary').scrollIntoView()})};
$('reset').onclick=()=>ask(()=>{$('params').reset();rows=structuredClone(inventory);render()});
$('edit').onclick=()=>{
 $('offers').innerHTML='<div class="scroll">'+table(['Lot','Stok kg','Rp/kg','Km PP','Mutu %','Margin','Bukti'],rows.map((r,i)=>'<tr><td>'+r.id+'</td>'+['stok_kg','harga_rp_kg','km_pp','mutu_persen','margin_poin'].map((k,j)=>'<td><input type="number" required min="'+(j<3?1:0)+'" max="'+[100000,1000000,5000,100,100][j]+'" aria-label="'+r.id+' '+k+'" id="v'+i+j+'" value="'+r[k]+'"></td>').join('')+'<td><input aria-label="Bukti '+r.id+'" id="b'+i+'" type="checkbox" '+(r.bukti?'checked':'')+'></td></tr>'))+'</div><p id="err" role="alert"></p><div class="actions"><button class="primary">Terapkan dan hitung ulang</button></div>';$('editor').showModal();
};
$('cancel').onclick=()=>$('editor').close();
$('offers').onsubmit=ev=>{
 ev.preventDefault();const next=rows.map((r,i)=>{let v={...r,bukti:+$('b'+i).checked};['stok_kg','harga_rp_kg','km_pp','mutu_persen','margin_poin'].forEach((k,j)=>v[k]=+$('v'+i+j).value);return v});
 if(next.some(r=>r.margin_poin>r.mutu_persen)){$('err').textContent='Margin tidak boleh melebihi mutu.';return}
 $('editor').close();if(!$('params').reportValidity())return;rows=next;render();window.scrollTo(0,0)
};
$('download').onclick=()=>{
 const summary=tab==='planning'?[['lot','pesan_kg','harga_rp_kg','km_pp','mutu_bawah_pct','tarif_rp_km','biaya_rp','mutu_min','toleransi_pct'],...p.items.map(v=>[v.id,v.x,v.harga_rp_kg,v.km_pp,v.mutu_persen-v.margin_poin,rate,v.x*v.harga_rp_kg+v.km_pp*rate,q,e])]:
 [['lot','pesan_kg','timbang_kg','mutu_uji_pct','terima_kg','tahan_kg','selisih_kg','status'],...receipt.records.map(v=>[...Object.values(v),'diperiksa']),...(receipt.extra?.items||[]).map(v=>[v.id,v.x,'','','','','','usulan_pengganti'])];
 const url=URL.createObjectURL(new Blob([summary.map(v=>v.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='CircuLink-simulasi-'+tab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
};
render();
// Setelah parameter diubah, tandai rencana terdahulu sampai dihitung ulang.
$('params').addEventListener('input',()=>{
 if(!$('stale'))$('summary').insertAdjacentHTML('afterbegin','<p class="info alert" id="stale" style="margin:0 0 12px">Parameter berubah. Tekan Hitung rencana untuk memperbarui hasil di bawah.</p>');
});
