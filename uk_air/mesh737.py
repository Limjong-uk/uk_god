"""B737 2D geometry feasibility only. No viscous wall layers."""
from pathlib import Path
from urllib.request import urlopen
import gmsh
import numpy as np

SOURCE = "https://raw.githubusercontent.com/kennyjensen/uiuc_airfoil_database/744a90250fa7e95f8873f5ff4354da4d3dea8d52/"
ROOT = Path(__file__).resolve().parent / ".local"


def check(name):
    path = ROOT / (name + ".dat")
    if not path.exists():
        with urlopen(SOURCE + path.name, timeout=20) as src:
            path.write_bytes(src.read())
    xy = np.loadtxt(path, skiprows=1)
    i = xy[:, 0].argmin()
    top, bottom = xy[i::-1], xy[i:]
    assert all((np.diff(side[:, 0]) > 0).all() for side in (top, bottom))
    x = np.unique(xy[:, 0])
    thickness = np.interp(x, *top.T) - np.interp(x, *bottom.T)
    assert x[0] == 0 and x[-1] == 1 and (thickness[1:] > 0).all()
    gmsh.model.add(name)
    geo = gmsh.model.geo
    # Preserve the measured vertices and finite trailing edge.
    pts = [geo.addPoint(u, v, 0, min(.006, .0005 + .08*min(u, 1-u))) for u,v in xy]
    wall = [geo.addLine(a,b) for a,b in zip(pts,pts[1:]+pts[:1])]
    center = geo.addPoint(.5,0,0)
    ring = [geo.addPoint(.5+u,v,0,1.5) for u,v in [(20,0),(0,20),(-20,0),(0,-20)]]
    far = [geo.addCircleArc(a,center,b) for a,b in zip(ring,ring[1:]+ring[:1])]
    fluid = geo.addPlaneSurface([geo.addCurveLoop(far),geo.addCurveLoop(wall)])
    geo.synchronize()
    for dim, entities, label in [(1,wall,"airfoil"),(1,far,"farfield"),(2,[fluid],"fluid")]:
        gmsh.model.addPhysicalGroup(dim,entities,name=label)
    mesh = gmsh.model.mesh
    mesh.generate(2)
    tags, _ = mesh.getElementsByType(2)
    quality = mesh.getElementQualities(tags,"minSICN")
    assert quality.min() > 0
    gmsh.write(str(ROOT / (name+".su2")))
    print(name, len(xy), f"t/c={thickness.max():.4%} TE={thickness[-1]:.3%}",len(tags),round(quality.min(),3))
    gmsh.model.remove()


if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True)
    gmsh.initialize()
    try:
        gmsh.option.setNumber("General.Terminal",0)
        for suffix in "abcd":
            check("b737"+suffix)
    finally:
        gmsh.finalize()
