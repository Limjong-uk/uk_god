"""SU2 8.6.0, serial CPU. Run from uk_air after mesh737.py."""
import os, sys, subprocess
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
root=Path('.local').resolve()
solver=os.environ.get('SU2_CFD',str(root/'bin/SU2_CFD'))
def mesh(section,folder,n):
    xy=np.loadtxt(root/f'b737{section}.dat',skiprows=1)
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
    t=np.linspace(0,np.pi,n+1)
    d=.93*(1-np.cos(t))/2+.07*t/np.pi
    prof=CubicSpline(s,xy)(np.r_[s[22]*d,s[22]+(s[-1]-s[22])*d[1:]])
    # Include a flat base, preserve finite trailing edge.
    z=prof[:,0]+1j*prof[:,1]
    layers=[z]; step=5e-6; h=0
    while h<20:
        tangent=np.roll(z,-1)-np.roll(z,1)
        normal=-1j*tangent/abs(tangent)
        if h>.0002:
            normal=gaussian_filter1d(normal,min(n/14,h*n*.38),mode='wrap')
            normal/=abs(normal)
        z=z+step*normal
        if h>.002:
            z+=min(.26,h*.7)*(np.roll(z,-1)+np.roll(z,1)-2*z)
        layers.append(z);h+=step;step*=1.20
    grid=np.array(layers)
    m=len(z)
    ids=np.arange(grid.size).reshape(grid.shape)
    q=np.stack([ids[:-1],ids[1:],np.roll(ids[1:],-1,1),np.roll(ids[:-1],-1,1)],-1).reshape(-1,4)
    edges=np.diff(grid.ravel()[q[:,[0,1,2,3,0]]],axis=1)
    jac=(edges.conj()*np.roll(edges,-1,1)).imag
    if jac.min()<=0: raise ValueError((section,jac.min(),np.unravel_index(jac.argmin(),jac.shape)))
    with (folder/'wing.su2').open('w') as f:
        print('NDIME= 2\nNELEM=',len(q),file=f)
        np.savetxt(f,q,fmt='9 %d %d %d %d')
        print('NPOIN=',grid.size,file=f)
        np.savetxt(f,np.c_[grid.real.ravel(),grid.imag.ravel(),ids.ravel()],fmt='%.12g %.12g %d')
        print('NMARK= 2',file=f)
        for label,row in [('airfoil',ids[0,::-1]),('farfield',ids[-1])]:
            print('MARKER_TAG=',label,'\nMARKER_ELEMS=',m,file=f)
            np.savetxt(f,np.c_[row,np.roll(row,-1)],fmt='3 %d %d')
    np.save(folder/'grid.npy',grid)
def run(case):
    a,angle,N,*mach=case.split('_')
    folder=root/case;folder.mkdir(exist_ok=True)
    mesh(a,folder,int(N))
    cfg=Path('wing.cfg').read_text().replace('@ANGLE',angle)
    if mach:cfg=cfg.replace('MACH_NUMBER= 0.15','MACH_NUMBER= '+mach[0])
    (folder/'run.cfg').write_text(cfg)
    with (folder/'log').open('w') as f:
        subprocess.run([solver,'run.cfg'],cwd=folder,stdout=f,stderr=subprocess.STDOUT,check=True)
if __name__=='__main__':
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(3) as pool:list(pool.map(run,sys.argv[1:]))
