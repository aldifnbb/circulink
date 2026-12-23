"""Eksperimen sensitivitas. Distribusi gangguan dibuat untuk uji logika saja."""
import random, json, statistics as s
from mesin import lots, eligible, exhaustive, greedy
from uji import save, dump
def run():
    rng=random.Random(22122026)
    data=[]
    inputs=[]
    for case in range(1,1001):
        rows=[]
        for original in lots():
            a=dict(original)
            a['stok_kg']=round(a['stok_kg']*rng.randint(75,125)/100)
            a['harga_rp_kg']=round(a['harga_rp_kg']*rng.randint(90,110)/100)
            a['km_pp']=rng.randint(8,76)
            a['turun']=rng.choice([0,1,2,3])
            inputs.append(dict(uji=case,**a))
            rows.append(a)
        candidates=eligible(rows,95)
        p=exhaustive(candidates,1000,5000,0)
        naive=greedy(candidates,1000,5000)
        nearest=greedy(candidates,1000,5000,'km_pp')
        normal=exhaustive([z for z in rows if z['bukti'] and z['mutu_persen']>=95],1000,5000,0)
        def held(x):
            return sum(x['alokasi'].get(z['id'],0) for z in rows if z['mutu_persen']-z['turun']<95)
        data.append(dict(uji=case,biaya_rp=p['total'],harga_dulu_rp=naive['total'],dekat_dulu_rp=nearest['total'],
            tanpa_margin_rp=normal['total'],tahan_kg=held(p),tahan_tanpa_margin_kg=held(normal),
            alokasi=json.dumps(p['alokasi']),alokasi_tanpa_margin=json.dumps(normal['alokasi'])))
    save('masukan_gangguan.csv',inputs)
    save('gangguan.csv',data)
    summary={'seed':22122026,'n':len(data)}
    for k in ['harga_dulu_rp','dekat_dulu_rp','tanpa_margin_rp']:
        summary[k]={'n_lebih_murah':sum(d['biaya_rp']<d[k] for d in data),
            'median_penghematan_pct':round(s.median(100*(d[k]-d['biaya_rp'])/d[k] for d in data),3)}
    for k in ['tahan_kg','tahan_tanpa_margin_kg']:
        summary[k]={'rata_kg':s.mean(d[k] for d in data),'jumlah_ada_tahan':sum(d[k]>0 for d in data)}
    summary['selisih_rata_rp']=s.mean(d['biaya_rp']-d['tanpa_margin_rp'] for d in data)
    summary['n_margin_lebih_banyak_ditahan']=sum(d['tahan_kg']>d['tahan_tanpa_margin_kg'] for d in data)
    dump('gangguan.json',summary)
    print(summary)
if __name__=='__main__':run()
