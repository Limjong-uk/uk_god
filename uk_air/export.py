"""Encode SU2 conservative results as compressed JSON. Run after solve.py."""
from solve import root, np, Path
import json,base64,zlib
out=Path("results")
out.mkdir(exist_ok=True)
def pack(name,data):
    raw=json.dumps(data,separators=(',',':'),allow_nan=False).encode()
    (out/(name+'.txt')).write_bytes(base64.b64encode(zlib.compress(raw,9)))
def quant(arr,factor):
    return np.rint(arr*factor).astype(int).ravel().tolist()
def collect(case):
    folder=root/case
    section,angle,n,*extra=case.split('_')
    n=int(n)
    mach=float(extra[0]) if extra else .15
    if not (folder/'log').exists() or 'Exit Success' not in (folder/'log').read_text():return
    grid=np.load(folder/'grid.npy')
    info=np.loadtxt(folder/'history.csv',delimiter=',',skiprows=1)
    raw=np.loadtxt(folder/'restart.csv',delimiter=',',skiprows=1)
    assert np.allclose(raw[:,1]+1j*raw[:,2],grid.ravel())
    rho=raw[:,3]
    u,v=raw[:,4]/rho,raw[:,5]/rho
    P=.4*(raw[:,6]-rho*(.5*(u*u+v*v)+raw[:,7]))
    # SU2 standard air, dimensional reference, Reynolds-based initialization
    U=mach*(1.4*287.058*288.15)**.5
    mu=1.716e-5*(288.15/273.15)**1.5*(273.15+110.4)/(288.15+110.4)
    rinf=3e6*mu/U
    cp=(P-rinf*287.058*288.15)/(.5*rinf*U*U)
    m=grid.shape[1]
    assert abs(np.median(cp[-m:]))<.01
    wall=np.abs(grid[1]-grid[0])
    yp=np.sqrt(np.hypot(u[m:2*m],v[m:2*m])*wall*rho[:m]/mu)
    h=info[-1]
    item=dict(case=case,s=section,a=int(angle),M=mach,U=round(U,6),n=n,cl=h[11],cd=h[10],ld=h[11]/h[10],res=h[3],it=len(info),dcl=float(np.ptp(info[-100:,11])),dcd=float(np.ptp(info[-100:,10])),yp=float(yp.max()),cells=grid.size-m)
    print(case,*(round(item[x],6) for x in ['cl','cd','res','dcl','dcd','yp']),flush=True)
    if n==60:
        pack(section,[quant(grid.real,1e7),quant(grid.imag,1e7)])
        pack(case,[quant(u,100),quant(v,100),quant(cp,1000),info[::5,[2,3,11,10]].tolist()+[h[[2,3,11,10]].tolist()]])
    return item
cases=[f'{s}_{a}_60' for s in 'bc' for a in [-2,0,2,4,6,10,14,18,22]]+['b_2_60_0.10','b_2_60_0.20','b_2_45','b_2_90']
items=list(map(collect,cases))
missing = [name for name,item in zip(cases,items) if item is None]
if missing:
    raise RuntimeError(f"Missing completed cases: {missing}")
(out/'index.json').write_text(json.dumps(items,indent=1))
