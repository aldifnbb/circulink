"""Jalankan dari direktori mana pun. Menyimpan kembali hasil tolok ukur simulasi."""
from mesin import *
import json, statistics as st, scipy, sys
from itertools import product
OUT=ROOT/'hasil'
OUT.mkdir(exist_ok=True)
def save(name,records):
    with (OUT/name).open('w',newline='',encoding='utf-8') as f:
        w=csv.DictWriter(f,fieldnames=records[0].keys())
        w.writeheader()
        w.writerows(records)
def dump(name,obj):
    (OUT/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
def scenario(rows,d,q,r,e):
    ok=eligible(rows,q)
    result=solve(ok,d,r,e)
    oracle=exhaustive(ok,d,r,e)
    baseline=greedy(ok,d,r)
    nearby=greedy(ok,d,r,'km_pp')
    rec=dict(target_kg=d,mutu_min=q,tarif=r,toleransi_pct=e,layak_kg=sum(a['stok_kg'] for a in ok),
             status='layak' if result else 'stok_kurang')
    assert bool(result)==bool(oracle)==bool(baseline)==bool(nearby)
    if result:
        assert (result['total'],result['km'])==(oracle['total'],oracle['km'])
        assert result['min_rp']<=min(baseline['total'],nearby['total'])
        rec.update(harga_dulu_rp=baseline['total'],harga_dulu_km=baseline['km'],
                   dekat_dulu_rp=nearby['total'],dekat_dulu_km=nearby['km'],min_rp=result['min_rp'],
                   batas_rp=result['batas_rp'],rekomendasi_rp=result['total'],rekomendasi_km=result['km'],
                   selisih_rp=baseline['total']-result['total'],
                   alokasi=json.dumps(result['alokasi'],sort_keys=True))
    rec['cek_enumerasi']='cocok'
    return rec

def main():
    info=read('info3r_2026.csv')
    sipsn=read('sipsn_sampel_2025.csv')
    prices=read('harga_rujukan.csv')
    for data in (info,sipsn,prices):
        assert all(all(v.strip() for v in x.values()) for x in data)
        assert len({tuple(row.values()) for row in data})==len(data)
    assert all(0<=int(z['terkelola_kg'])<=int(z['masuk_kg']) for z in sipsn)
    total=sum(float(r['ton_terpilah']) for r in info)
    pet=next(float(r['ton_terpilah']) for r in info if r['jenis']=='PET')
    audit=dict(n_info3r=len(info),lima_material_ton=round(total,2),pet_ton=pet,
               porsi_dihitung_pct=round(100*pet/total,3),n_sipsn=len(sipsn),
               sampel_masuk_kg=sum(int(r['masuk_kg']) for r in sipsn),
               sampel_terkelola_kg=sum(int(r['terkelola_kg']) for r in sipsn),
               n_harga=len(prices),kosong=0,duplikat_penuh=0)
    dump('audit_publik.json',audit)
    rows=lots()
    tests=[scenario(rows,*vals) for vals in product([500,800,1000,1300,1800,2400,3000],[92,95,97,99],[2500,5000,7500],[0,2,5])]
    save('skenario.csv',tests)
    dump('kasus_web.json',tests)
    feasible=[v for v in tests if v['status']=='layak']
    base=[v for v in feasible if not v['toleransi_pct']]
    sensitivity=[]
    for eps in (0,2,5):
        group=[v for v in feasible if v['toleransi_pct']==eps]
        reductions=[100*v['selisih_rp']/v['harga_dulu_rp'] for v in group]
        sensitivity.append(dict(toleransi_pct=eps,n_layak=len(group),
           lebih_murah=sum(v>0 for v in reductions),sama=sum(v==0 for v in reductions),
           lebih_mahal=sum(v<0 for v in reductions),median_hemat_pct=round(st.median(reductions),3),
           min_hemat_pct=round(min(reductions),3),maks_hemat_pct=round(max(reductions),3),
           jarak_lebih_pendek_dari_min_biaya=sum(v['rekomendasi_km']<b['rekomendasi_km'] for v,b in zip(group,base)),
           median_km=st.median(v['rekomendasi_km'] for v in group)))
    save('sensitivitas.csv',sensitivity)
    summary=dict(python=sys.version.split()[0],scipy=scipy.__version__,total=len(tests),layak=len(feasible),
       kurang=len(tests)-len(feasible),cocok=len(tests),hasil=sensitivity)
    dump('ringkasan.json',summary)
    plan=solve(eligible(rows,95),1000,5000,0)
    tests_receipt=[]
    for name,events in [('sesuai',[('PET-01',400,98),('PET-03',600,99)]),
        ('kurang_40',[('PET-01',360,98),('PET-03',600,99)]),
        ('tahan_mutu',[('PET-01',400,94),('PET-03',600,99)]),
        ('selisih_dan_mutu',[('PET-01',360,93),('PET-03',580,98)])]:
        tests_receipt.append(dict(kasus=name,**receipt(rows,plan,95,5000,0,events)))
    dump('paspor.json',dict(rencana=plan,riwayat=tests_receipt))
    print(audit,summary,tests_receipt[1],sep='\n')
    print(next(v for v,b in zip([z for z in feasible if z['toleransi_pct']==2],base) if v['rekomendasi_km']<b['rekomendasi_km']))
if __name__=='__main__':main()
