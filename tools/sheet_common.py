"""Hàm dùng chung để cắt sprite từ sheet AI: bỏ nền, hạ độ phân giải kiểu box, dọn viền sáng."""
import sys, os, glob
from PIL import Image
import numpy as np
from collections import deque, Counter
N4=((1,0),(-1,0),(0,1),(0,-1))

def palette(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(int).reshape(-1,3)
    light=a.mean(1); sat=a.max(1)-a.min(1)
    sel=a[(sat<30)&(light>170)][::5]//4*4
    tot=len(sel)
    return np.array([c for c,n in Counter(map(tuple,sel)).most_common(24) if n>tot*0.004],float)+2

def is_bg(rgb,pal,thr=14):
    d=np.min(np.linalg.norm(rgb[:,:,None,:]-pal[None,None,:,:],axis=3),axis=2)
    return d<thr

def components(mask, conn8=False):
    h,w=mask.shape; lab=np.zeros((h,w),np.int32); out=[]; k=0
    nb=N4 if not conn8 else [(dy,dx) for dy in (-1,0,1) for dx in (-1,0,1) if dy or dx]
    ys,xs=np.nonzero(mask)
    for sy,sx in zip(ys,xs):
        if lab[sy,sx]: continue
        k+=1; lab[sy,sx]=k; q=deque([(sy,sx)]); pts=[]
        while q:
            y,x=q.popleft(); pts.append((y,x))
            for dy,dx in nb:
                ny,nx=y+dy,x+dx
                if 0<=ny<h and 0<=nx<w and mask[ny,nx] and not lab[ny,nx]:
                    lab[ny,nx]=k; q.append((ny,nx))
        out.append(pts)
    return out

def flood_border(bgmask):
    h,w=bgmask.shape; seen=np.zeros((h,w),bool); q=deque()
    for x in range(w):
        for y in (0,h-1):
            if bgmask[y,x] and not seen[y,x]: seen[y,x]=1; q.append((y,x))
    for y in range(h):
        for x in (0,w-1):
            if bgmask[y,x] and not seen[y,x]: seen[y,x]=1; q.append((y,x))
    while q:
        y,x=q.popleft()
        for dy,dx in N4:
            ny,nx=y+dy,x+dx
            if 0<=ny<h and 0<=nx<w and bgmask[ny,nx] and not seen[ny,nx]:
                seen[ny,nx]=1; q.append((ny,nx))
    return seen

def clean_full(a, pal, fringe=2, hole_min=10):
    rgb=a[:,:,:3].astype(float); op=a[:,:,3]>0
    # 1) nền kẹt bên trong (khe chân, nan bánh xe, khe rào...)
    hb=op & is_bg(rgb,pal)
    for comp in components(hb):
        if len(comp)>=hole_min:
            for y,x in comp: a[y,x,3]=0
    # 2) viền trắng răng cưa nối với vùng trong suốt
    soft=is_bg(rgb,pal,32)
    for _ in range(fringe):
        t=a[:,:,3]==0
        adj=np.zeros_like(t)
        adj[1:]|=t[:-1]; adj[:-1]|=t[1:]; adj[:,1:]|=t[:,:-1]; adj[:,:-1]|=t[:,1:]
        kill=(a[:,:,3]>0)&adj&soft
        if not kill.any(): break
        a[kill,3]=0
    return a

def down(a, s, athr=128):
    arr=a.astype(float); al=arr[:,:,3:]/255; arr[:,:,:3]*=al
    im=Image.fromarray(arr.astype(np.uint8),'RGBA'); w,h=im.size
    sm=np.asarray(im.resize((max(1,round(w*s)),max(1,round(h*s))),Image.BOX)).astype(float)
    al=sm[:,:,3:]/255; rgb=np.where(al>0,sm[:,:,:3]/np.maximum(al,1e-6),0)
    o=np.dstack([np.clip(rgb,0,255),np.where(sm[:,:,3]>athr,255,0)]).astype(np.uint8)
    return o

def post(o):
    # bỏ chấm lẻ <=2px
    for comp in components(o[:,:,3]>0, conn8=True):
        if len(comp)<=2:
            for y,x in comp: o[y,x,3]=0
    # viền sáng còn sót
    rgb=o[:,:,:3].astype(int); light=rgb.mean(2); sat=rgb.max(2)-rgb.min(2)
    t=o[:,:,3]==0; adj=np.zeros_like(t)
    adj[1:]|=t[:-1]; adj[:-1]|=t[1:]; adj[:,1:]|=t[:,:-1]; adj[:,:-1]|=t[:,1:]
    o[(o[:,:,3]>0)&adj&(light>205)&(sat<35),3]=0
    return o

def save(o,path): Image.fromarray(o,'RGBA').save(path)

def sheet_cells(src, xs, ys, scale, out, top=4, bottom=3, light=178, sat=40, nogreen=(), deshadow=0):
    os.makedirs(out,exist_ok=True)
    A=np.asarray(Image.open(src).convert('RGBA')).copy(); pal=palette(src); n=0
    for (y0,y1) in ys:
        for c in range(len(xs)-1):
            n+=1
            cell=A[y0+top:y1-bottom, xs[c]+4:xs[c+1]-3].copy()
            rgb=cell[:,:,:3].astype(int); L=rgb.mean(2); S=rgb.max(2)-rgb.min(2)
            if n in nogreen:
                cell[(rgb[:,:,1]>rgb[:,:,0]+15)&(rgb[:,:,1]>rgb[:,:,2]+10),3]=0
            cell[flood_border((L>light)&(S<sat)),3]=0
            if deshadow: cell[(S<deshadow)&(L>150),3]=0
            cell=clean_full(cell,pal)
            save(post(down(cell,scale)), f'{out}/f{n:02d}.png')

def piece(path, scale, pal, out):
    a=np.asarray(Image.open(path).convert('RGBA')).copy()
    a=clean_full(a,pal)
    save(post(down(a,scale)), out)



# ---- sửa viền nhạt (edgefix)
def fix(path):
    im=np.array(Image.open(path).convert('RGBA')).astype(int)
    H,W=im.shape[:2]; changed=0
    for it in range(3):
        a=im[...,3]>0; rgb=im[...,:3]
        L=rgb.mean(2); S=rgb.max(2)-rgb.min(2)
        pale=(L>150)&(S<70)
        new=im.copy()
        for y in range(H):
            for x in range(W):
                if not a[y,x]: continue
                ys=slice(max(0,y-1),y+2); xs=slice(max(0,x-1),x+2)
                na=a[ys,xs].copy(); na[min(y,1),min(x,1)]=False
                n_op=na.sum()
                border=n_op<8 and (na.size<9 or n_op< na.size-1) or y in(0,H-1) or x in(0,W-1)
                nb_rgb=rgb[ys,xs][na]; nb_pale=pale[ys,xs][na].sum()
                if n_op<=2 and pale[y,x]:
                    new[y,x,3]=0; changed+=1; continue
                if n_op==0: continue
                mL=nb_rgb.mean(0).mean()
                if pale[y,x] and L[y,x]>mL+28 and (border or nb_pale<=1):
                    darker=nb_rgb[nb_rgb.mean(1)<L[y,x]-10]
                    if len(darker)==0: continue
                    new[y,x,:3]=darker.mean(0); changed+=1
        im=new
    Image.fromarray(im.astype(np.uint8)).save(path)
    return changed
