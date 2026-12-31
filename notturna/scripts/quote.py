# quote.py dem.tif sud ovest nord est esce.json : quote del terreno, tolti case e alberi (apertura morfologica), in gradi
import rasterio, numpy as np, sys, json
from rasterio.windows import from_bounds
from scipy.ndimage import grey_opening, gaussian_filter, zoom
f=rasterio.open(sys.argv[1]); s,w,n,e=map(float,sys.argv[2:6]); W=from_bounds(w,s,e,n,f.transform).round_offsets().round_lengths(); a=f.read(1,window=W).astype(float); t=f.window_transform(W)
b=gaussian_filter(grey_opening(a,(3,4)),1.0); print(a.shape,'case e alberi tolti: media',(a-b).mean().round(2),'max',(a-b).max().round(1))
json.dump({'lat0':t.f+t.e/2,'lon0':t.c+t.a/2,'dlat':t.e,'dlon':t.a,'righe':b.shape[0],'colonne':b.shape[1],'q':[round(float(v),1) for v in b.ravel()]},open(sys.argv[6],'w'))
