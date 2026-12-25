# A small stand-in for cairocffi: the few calls the painter uses, straight to the system's libcairo (no install needed)
import ctypes as C, numpy as np
_c = C.CDLL('libcairo.so.2'); d, p, i = C.c_double, C.c_void_p, C.c_int
FORMAT_ARGB32 = 0; LINE_CAP_BUTT, LINE_CAP_ROUND, LINE_CAP_SQUARE = 0, 1, 2; LINE_JOIN_MITER, LINE_JOIN_ROUND, LINE_JOIN_BEVEL = 0, 1, 2
def _f(n, res, *a): f = getattr(_c, 'cairo_' + n); f.restype = res; f.argtypes = list(a); return f
_new = _f('image_surface_create_for_data', p, p, i, i, i, i); _ctx = _f('create', p, p); _flush = _f('surface_flush', None, p); _des = _f('destroy', None, p); _sdes = _f('surface_destroy', None, p)
_lin = _f('pattern_create_linear', p, d, d, d, d); _rad = _f('pattern_create_radial', p, d, d, d, d, d, d); _stop = _f('pattern_add_color_stop_rgba', None, p, d, d, d, d, d); _src = _f('set_source', None, p, p)
class ImageSurface:
    def __init__(s, fmt, W, H): s.buf = np.zeros((H, W, 4), np.uint8); s.W, s.H = W, H; s.ptr = _new(s.buf.ctypes.data, 0, W, H, W * 4)
    def flush(s): _flush(s.ptr)
    def get_data(s): return s.buf
    def get_stride(s): return s.W * 4
    def __del__(s): _sdes(s.ptr)
class Gradient:
    def __init__(s, ptr): s.ptr = ptr
    def stop(s, t, r, g, b, a=1): _stop(s.ptr, t, r, g, b, a); return s
def linear(*a): return Gradient(_lin(*map(float, a)))
def radial(*a): return Gradient(_rad(*map(float, a)))
class Context:
    def __init__(s, surf): s.surf = surf; s.ptr = _ctx(surf.ptr)
    def set_source(s, g): _src(s.ptr, g.ptr)
    def __del__(s): _des(s.ptr)
for n, a in dict(set_line_cap=[i], set_line_join=[i], set_source_rgba=[d] * 4, set_line_width=[d], move_to=[d] * 2, line_to=[d] * 2, curve_to=[d] * 6, rel_line_to=[d] * 2, rel_curve_to=[d] * 6, close_path=[], stroke=[], stroke_preserve=[], fill=[], fill_preserve=[], rectangle=[d] * 4, arc=[d] * 5, arc_negative=[d] * 5, new_path=[], new_sub_path=[], clip=[], reset_clip=[], save=[], restore=[], translate=[d] * 2, scale=[d] * 2, rotate=[d], set_operator=[i]).items():
    def mk(f): return lambda s, *v: f(s.ptr, *[float(x) if t is d else int(x) for x, t in zip(v, f.argtypes[1:])])
    setattr(Context, n, mk(_f(n, None, p, *a)))
