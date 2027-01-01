# Cut Nico out of his plain background. The picture of him is not touched.
import bpy, numpy as np, sys, os
a, b = sys.argv[sys.argv.index('--')+1:][:2]; im = bpy.data.images.load(os.path.abspath(a)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; p = np.array(im.pixels[:], dtype=np.float32).reshape(h, w, 4)[:, :, :3]; 
def blur(x, n):
    for ax in (0, 1):
        for _ in range(2): x = (np.roll(x, 1, ax)+x*2+np.roll(x, -1, ax))/4 if n == 1 else sum(np.roll(x, i, ax) for i in range(-n, n+1))/(2*n+1)
    return x
ys, xs = np.mgrid[0:h, 0:w]; ys = ys/h-.5; xs = xs/w-.5; edge = np.zeros((h, w), bool); edge[:, :60] = edge[:, -60:] = True; edge[-60:] = True; edge[:60] = True; A = np.stack([np.ones_like(xs), xs, ys, xs*xs, ys*ys, xs*ys], -1); k, *_ = np.linalg.lstsq(A[edge], p[edge], rcond=None); bg = A@k  # the background is a soft even gradient
d = p-bg; chroma = np.abs((d[..., 2]-d[..., 0])); dist = np.sqrt((d**2).sum(-1)); score = np.maximum(dist/.05, chroma/.028); score = blur(score, 1); near = score < 1.0
Y, X = np.mgrid[0:h, 0:w]; Y = (h-1-Y)/2.006; X = X/2.006; sat = (p.max(-1)-p.min(-1))/np.maximum(p.max(-1), .01); low = Y > 690; near |= low & (blur(sat, 1) < .15)
for cx, cy, rx, ry in ((280, 262, 110, 88), (297, 122, 84, 66), (218, 872, 46, 24), (362, 872, 62, 26), (235, 160, 24, 40), (360, 150, 22, 42)): near &= ~(((X-cx)/rx)**2+((Y-cy)/ry)**2 < 1)
seen = np.zeros((h, w), bool); seen[(np.abs(X-289) < 5) & (Y > 770) & (Y < 800)] = True; seen[0] = seen[-1] = True; seen[:, 0] = seen[:, -1] = True; seen &= near
while True:  # flood in from the edges only, so the white of his eyes and beard stay his
    n = seen.copy()
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
        for _ in range(6): n |= np.roll(n, s, ax) & near
    if (n == seen).all(): break
    seen = n
al = blur(np.where(seen, 0., 1.).astype(np.float32), 1); al = np.clip((al-.35)/.5, 0, 1); q = np.clip((p-bg*(1-al[..., None]))/np.maximum(al[..., None], .05), 0, 1); out = np.concatenate([np.where(al[..., None] > .98, p, q), al[..., None]], -1).astype(np.float32)
o = bpy.data.images.new('o', w, h, alpha=True, float_buffer=False); o.colorspace_settings.name = 'Non-Color'; o.alpha_mode = 'CHANNEL_PACKED'; o.pixels.foreach_set(out.ravel()); o.file_format = 'PNG'; o.filepath_raw = os.path.abspath(b); o.save(); print('BAKED cut', w, h, float(al.mean()))
