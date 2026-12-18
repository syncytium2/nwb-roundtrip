# Written from the numbered steps (the words) only.
import h5py, hashlib, sys
import numpy as np
p = "/private/tmp/claude-501/s/897733970317/scratchpad/outsider/c/recording.nwb"
outdir = "/private/tmp/claude-501/s/897733970317/scratchpad/outsider/work-c/mine"
import os
os.makedirs(outdir, exist_ok=True)
f = h5py.File(p, "r")
o = f["/general/original_file"]
size = int(o.attrs["size"])
buf = bytearray(size)
cnt = np.zeros(size, dtype=np.int32)
res = o["residual"][()]
print("residual", o["residual"].shape, o["residual"].dtype, "runs", o["residual_runs"].shape, o["residual_runs"].dtype)
res = bytes(np.asarray(res).tobytes())
pos = 0
for off, ln in o["residual_runs"][()]:
    off = int(off); ln = int(ln)
    buf[off:off+ln] = res[pos:pos+ln]
    cnt[off:off+ln] += 1
    pos += ln
print("residual used", pos, "of", len(res))
seg = o["segments"]
print("segments columns:", {k: (seg[k].shape, str(seg[k].dtype)) for k in seg})
n = len(seg["data_path"])
def s(x):
    return x.decode() if isinstance(x, bytes) else str(x)
for i in range(n):
    path = s(seg["data_path"][i])
    d = f[path]
    bo = s(seg["byte_order"][i])
    assert bo in ("little", "big"), bo
    a = d[()]
    raw = a.astype(a.dtype.newbyteorder("<" if bo == "little" else ">")).tobytes()
    assert d.dtype.itemsize == int(seg["bytes_per_sample"][i]), (path, d.dtype)
    assert d.size == int(seg["count"][i])
    off = int(seg["offset"][i]); bb = int(seg["block_bytes"][i])
    if i < 3:
        print(i, path, d.shape, d.dtype, bo, off, bb, int(seg["block_skip"][i]) if "block_skip" in seg else None)
    if bb == 0:
        buf[off:off+len(raw)] = raw
        cnt[off:off+len(raw)] += 1
    else:
        skip = int(seg["block_skip"][i])
        k = 0
        for j in range(0, len(raw), bb):
            piece = raw[j:j+bb]
            at = off + k*skip
            buf[at:at+len(piece)] = piece
            cnt[at:at+len(piece)] += 1
            k += 1
print("rows", n, "coverage min/max", cnt.min(), cnt.max(), "len", len(buf))
h = hashlib.sha256(bytes(buf)).hexdigest()
print("sha256", h)
print("expected", o.attrs["sha256"], "MATCH" if h == o.attrs["sha256"] else "NO MATCH")
name = s(o.attrs["file_name"])
open(os.path.join(outdir, name), "wb").write(bytes(buf))
print("children of original_file:", [(k, dict(o[k].attrs).get("neurodata_type")) for k in o])
