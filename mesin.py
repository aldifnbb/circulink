"""CircuLink | CUVAVE. Satu pembeli, pasokan integer dalam kilogram bruto lot."""
from pathlib import Path
from itertools import combinations
import csv
import numpy as np
from scipy.optimize import milp, Bounds, LinearConstraint

ROOT = Path(__file__).resolve().parent
def read(name):
    with (ROOT/'data'/name).open(encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))

def lots():
    rows = [{k:int(v) if k!='id' else v for k,v in row.items()}
            for row in read('lot_simulasi.csv')]
    if len({r['id'] for r in rows}) != len(rows) or not rows:
        raise ValueError('ID lot ganda atau kosong')
    for r in rows:
        if (not r['id'] or min(r['stok_kg'],r['km_pp'],r['harga_rp_kg']) <= 0
            or not 0 <= r['margin_poin'] <= r['mutu_persen'] <= 100
            or r['bukti'] not in (0,1)):
            raise ValueError('Lot tidak valid')
    return rows

def eligible(rows,q):
    return [r for r in rows if r['bukti'] and r['mutu_persen']-r['margin_poin']>=q]

def summary(rows,x,rate):
    kg = sum(x)
    km = sum(r['km_pp'] for r,v in zip(rows,x) if v)
    mat = sum(r['harga_rp_kg']*v for r,v in zip(rows,x))
    return dict(kg=kg,km=km,material=mat,angkut=km*rate,total=mat+km*rate,
                alokasi={r['id']:int(v) for r,v in zip(rows,x) if v})

def greedy(rows,demand,rate,by='harga_rp_kg'):
    order=sorted(rows,key=lambda r:(r[by],r['id']))
    left=demand
    x=[]
    for r in order:
        take=min(left,r['stok_kg'])
        x.append(take)
        left-=take
    return summary(order,x,rate) if left==0 else None

def exhaustive(rows,demand,rate,eps):
    # Acuan independen untuk lot kecil. Untuk tiap himpunan pemasok, biaya
    # angkut konstan. Isi stok termurah dahulu. Subset juga ikut diperiksa.
    plans=[]
    for n in range(1,len(rows)+1):
        for group in combinations(rows,n):
            p=greedy(group,demand,rate)
            if p: plans.append(p)
    if not plans:return None
    cheapest=min(p['total'] for p in plans)
    return min((p for p in plans if 100*p['total']<=cheapest*(100+eps)),
               key=lambda p:(p['km'],p['total']))

def solve(rows,demand,rate,eps=0):
    """rows harus sudah lolos pemeriksaan mutu dan dokumen."""
    if not all(type(x) is int for x in (demand,rate,eps)) or demand<1 or rate<0 or not 0<=eps<=100:
        raise ValueError('Parameter tidak valid')
    n=len(rows)
    stock=np.array([r['stok_kg'] for r in rows])
    if demand>stock.sum():return None
    price=np.array([r['harga_rp_kg'] for r in rows])
    km=np.array([r['km_pp'] for r in rows])
    cost=np.r_[price,km*rate]
    travel=np.r_[np.zeros(n),km]
    # z=(x,y), x integer kg, y biner. y <= x <= stok*y
    constraints=[LinearConstraint(np.r_[np.ones(n),np.zeros(n)],demand,demand),
        LinearConstraint(np.c_[np.eye(n),-np.diag(stock)],-np.inf,0),
        LinearConstraint(np.c_[np.eye(n),-np.eye(n)],0,np.inf)]
    def run(obj):
        result=milp(obj,integrality=np.ones(2*n),bounds=Bounds(0,np.r_[stock,np.ones(n)]),
                    constraints=constraints,options={'mip_rel_gap':0.0})
        if not result.success:raise RuntimeError(result.message)
        z=np.rint(result.x).astype(int)
        if not (z[:n].sum()==demand and np.all(z[:n]>=0) and np.all(z[:n]<=stock)
                and np.array_equal(z[n:],(z[:n]>0).astype(int))):
            raise AssertionError('Solusi di luar batas')
        return summary(rows,z[:n].tolist(),rate)
    cheapest=run(cost)
    cap=cheapest['total']*(100+eps)//100
    constraints.append(LinearConstraint(cost,-np.inf,cap))
    shortest=run(travel)
    constraints.append(LinearConstraint(travel,-np.inf,shortest['km']))
    chosen=run(cost)
    assert chosen['total']<=cap and chosen['km']==shortest['km']
    chosen.update(min_rp=cheapest['total'],batas_rp=cap)
    return chosen

def receipt(rows,plan,q,rate,eps,events):
    """Satu penerimaan per lot. Semua lot yang dipesan ditutup untuk putaran kedua."""
    logged={}
    for key,weighed,grade in events:
        if key in logged or key not in plan['alokasi']:raise ValueError('ID ganda/tidak dipesan')
        if type(weighed) is not int or not 0<=weighed<=plan['alokasi'][key]:
            raise ValueError('Timbangan di luar rentang')
        if not isinstance(grade,(int,float)) or not 0<=grade<=100:raise ValueError('Mutu salah')
        logged[key]=dict(timbang=weighed,mutu=grade,terima=weighed if grade>=q else 0,
                         tahan=weighed if grade<q else 0,selisih=plan['alokasi'][key]-weighed)
    if logged.keys()!=plan['alokasi'].keys():raise ValueError('Penerimaan belum lengkap')
    accepted=sum(v['terima'] for v in logged.values())
    gap=plan['kg']-accepted
    assert gap==sum(v['tahan']+v['selisih'] for v in logged.values())
    reserve=[r for r in eligible(rows,q) if r['id'] not in logged]
    return dict(catatan=logged,diterima=accepted,kekurangan=gap,
                pengganti=solve(reserve,gap,rate,eps) if gap else None)
