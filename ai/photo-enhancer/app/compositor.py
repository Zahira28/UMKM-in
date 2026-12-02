import numpy as np
from PIL import Image, ImageEnhance, ImageDraw, ImageFilter

def render_studio(asset,s):
    W,H=s['canvas']['width'],s['canvas']['height']; p=s['product']; sh=s['shadow']; bg=s['background']
    yy,xx=np.ogrid[:H,:W]; lx={'left':.25,'right':.75,'center':.5}[bg['light_direction']]
    light=.86+.20*np.exp(-((xx/W-lx)**2/.22+(yy/H-.25)**2/.35))+.07/(1+np.exp(-(yy/H-.65)*18))
    canvas=Image.fromarray(np.clip(light[:,:,None]*np.array(bg['color']),0,255).astype('uint8')).convert('RGBA')
    rgb=asset.convert('RGB')
    for cls,key in [(ImageEnhance.Brightness,'brightness'),(ImageEnhance.Contrast,'contrast'),(ImageEnhance.Color,'saturation')]: rgb=cls(rgb).enhance(p[key])
    rgb.putalpha(asset.getchannel('A'))
    obj=rgb.resize((max(1,round(asset.width*p['scale'])),max(1,round(asset.height*p['scale']))),Image.Resampling.LANCZOS).rotate(-p['rotation'],expand=True,resample=Image.Resampling.BICUBIC)
    x=round(p['x']-obj.width/2); y=round(p['y']-obj.height/2)
    ys,xs=np.where(np.asarray(obj.getchannel('A'))>140)
    if len(ys) and sh['enabled'] and sh['opacity']>0:
        bottom=int(ys.max()); band=ys>=bottom-max(4,int(obj.height*.05)); left,right=int(xs[band].min()),int(xs[band].max())
        cx=x+(left+right)/2+sh['offset_x']; cy=y+bottom+sh['offset_y']; rx=max(2,(xs.max()-xs.min())*sh['scale_x']/2); ry=max(2,(ys.max()-ys.min())*sh['scale_y']/2)
        for a,b,cx0,cy0,opacity,blur in [(rx,ry,cx,cy,sh['opacity']*.55,sh['blur']),(max(3,(right-left)/2),max(2,ry*.22),x+(left+right)/2,y+bottom,sh['opacity']*.8,max(1,sh['blur']*.2))]:
            m=Image.new('L',(W,H)); ImageDraw.Draw(m).ellipse((cx0-a,cy0-b,cx0+a,cy0+b),fill=round(255*opacity)); layer=Image.new('RGBA',(W,H),sh['color']); layer.putalpha(m.filter(ImageFilter.GaussianBlur(blur))); canvas=Image.alpha_composite(canvas,layer)
    canvas.alpha_composite(obj,(x,y)); return canvas.convert('RGB')
