import sys,os
from PIL import Image, ImageEnhance
import numpy as np
src='assets/boss'; dst='assets/boss_hd'
os.makedirs(dst,exist_ok=True)
for i in range(1,25):
    im=Image.open(f'{src}/f{i:02d}.png').convert('RGBA')
    W,H=im.size
    # pad 1px for outline
    pad=Image.new('RGBA',(W+2,H+2),(0,0,0,0)); pad.paste(im,(1,1))
    a=np.array(pad).astype(int)
    al=a[:,:,3]>40
    rgb=a[:,:,:3].astype(float)
    # contrast + brightness lift on body (dark armor reads as mud under orange light)
    lum=rgb.mean(axis=2,keepdims=True)
    rgb=(rgb-lum)*1.35+lum           # saturation
    rgb=(rgb-70)*1.3+70+18           # contrast around dark mid + lift
    rgb=np.clip(rgb,0,255)
    # rim highlight: pixels with transparent neighbour above/left get brighter
    up=np.roll(al,1,axis=0); lf=np.roll(al,1,axis=1)
    rim=al & (~up | ~lf)
    rgb[rim]=np.clip(rgb[rim]*1.25+20,0,255)
    out=np.zeros_like(a)
    out[:,:,:3]=rgb; out[:,:,3]=np.where(al,255,0)
    # 1px dark outline
    nb=np.zeros_like(al)
    for dy,dx in [(-1,0),(1,0),(0,-1),(0,1)]:
        nb|=np.roll(np.roll(al,dy,axis=0),dx,axis=1)
    ol=nb & ~al
    out[ol]=[18,8,24,255]
    Image.fromarray(out.astype(np.uint8)).save(f'{dst}/f{i:02d}.png')
