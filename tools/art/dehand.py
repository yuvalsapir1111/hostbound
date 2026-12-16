# Usage: python3 tools/art/dehand.py (run in a folder with items.json = [[file, sheetName], ...]); writes clean/<file>
# Removes Gemini's painted hands (and robed sleeve cuffs) from weapon sheets, leaving the weapon only.
import numpy as np, json, os, sys
from PIL import Image
from scipy import ndimage
import numpy as np, colorsys, sys, json
from PIL import Image
from scipy import ndimage
def hsv(a):
    a=a.astype(np.float32)/255; mx=a.max(2); mn=a.min(2); d=mx-mn+1e-6
    r,g,b=a[...,0],a[...,1],a[...,2]
    h=np.where(mx==r, ((g-b)/d)%6, np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    s=np.where(mx>0,d/(mx+1e-6),0)
    return h,s,mx
def mask(a, lo=0.08, hi=0.42):
    h,s,v=hsv(a)
    m=((h>=34)&(h<=80)&(s>=lo)&(s<=hi)&(v>0.28)) | ((h>=34)&(h<=110)&(s>=0.1)&(s<=0.45)&(v>0.14)&(v<=0.4))
    m=ndimage.binary_opening(m,iterations=1)
    lab,n=ndimage.label(m)
    if n: m=np.isin(lab,np.where(ndimage.sum(m,lab,range(1,n+1))>60)[0]+1)
    return m
def clean(a, grow=int(os.environ.get('GROW', 14))):
    h,s,v=hsv(a)
    hand=mask(a)
    steel=(s<0.14)&(v>0.42)
    wood=(h>=8)&(h<34)&(s>=0.33)&(v>0.18)
    red=((h<14)|(h>330))&(s>0.35)&(v>0.2)
    gold=(h>=34)&(h<60)&(s>0.45)&(v>0.35)
    core=steel|wood|red|gold
    core=ndimage.binary_opening(core,iterations=1)
    lit=v>0.12
    free=lit&~core
    reg=hand.copy()
    for _ in range(grow):
        reg=ndimage.binary_dilation(reg)&(free|hand)
    # the hand's ink outline: dark pixels around what goes, unless they touch the weapon
    ink=ndimage.binary_dilation(reg,iterations=3)&(v<0.22)&~ndimage.binary_dilation(core,iterations=1)
    gone=reg|ink
    out=a.copy(); out[gone]=0
    # what the fist covered splits the weapon: a pommel or handle end left on the far side would float, so in each
    # cell only the big pieces stay (a two-handed shaft's other half is big and stays)
    CH,CW=a.shape[0]//6,a.shape[1]//6
    on=out.max(axis=2)>30
    for r in range(6):
        for c in range(6):
            sl=(slice(r*CH,(r+1)*CH),slice(c*CW,(c+1)*CW))
            lab,n=ndimage.label(ndimage.binary_dilation(on[sl],iterations=2))
            if n<2: continue
            sz=ndimage.sum(on[sl],lab,range(1,n+1))
            small=np.isin(lab,np.where(sz<0.22*sz.max())[0]+1)
            cell=out[sl]; cell[small]=0; gone[sl]|=small
    if int(os.environ.get('GAP',0))==0: return out, gone
    # where a hand held a shaft or a grip, the weapon now has a gap: close it along the weapon's own direction,
    # only inside what was removed, with the colour of the nearest weapon pixel
    on=out.max(axis=2)>30
    for r in range(6):
        for c in range(6):
            sl=(slice(r*CH,(r+1)*CH),slice(c*CW,(c+1)*CW))
            Wm=on[sl]
            ys,xs=np.nonzero(Wm)
            if len(xs)<80: continue
            cov=np.cov(np.vstack([xs,ys])); ev,evec=np.linalg.eigh(cov); d=evec[:,1]
            L=int(os.environ.get('GAP',44)); se=np.zeros((2*L+1,2*L+1),bool)
            for t in np.linspace(-L,L,4*L+1): se[int(round(L+t*d[1])),int(round(L+t*d[0]))]=True
            closed=ndimage.binary_closing(np.pad(Wm,L),structure=se)[L:-L,L:-L]
            fill=closed&~Wm&ndimage.binary_dilation(gone[sl],iterations=2)
            if not fill.any(): continue
            # only thin fills: a shaft or grip is a few pixels across; a wide fill is a smear where a hand was
            pdir=np.array([-d[1],d[0]]); lf,nf=ndimage.label(fill)
            for k in range(1,nf+1):
                fy,fx=np.nonzero(lf==k); pr=fx*pdir[0]+fy*pdir[1]
                if pr.max()-pr.min()>int(os.environ.get('THIN',11)): fill[lf==k]=False
            if not fill.any(): continue
            _,(iy,ix)=ndimage.distance_transform_edt(~Wm,return_indices=True)
            cell=out[sl]; cell[fill]=cell[iy[fill],ix[fill]]
    return out, gone
if __name__=='__main__':
    items=json.load(open('items.json')); os.makedirs('clean',exist_ok=True)
    tiles=[]
    for f,n in items:
        a=np.asarray(Image.open(f).convert('RGB'))
        o,g=clean(a)
        Image.fromarray(o).save('clean/'+f)
        p=a.copy(); p[g]=[255,0,255]
        tiles.append(Image.fromarray(np.concatenate([p,o],axis=1)).resize((624,468)))
    for k in range(0,len(tiles),4):
        T=tiles[k:k+4]; im=Image.new('RGB',(624*len(T),468))
        for i,t in enumerate(T): im.paste(t,(624*i,0))
        im.save(f'dh_{k//4}.png')
