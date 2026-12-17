"""The NWB core and HDMF schemas as pynwb caches them in a file, written to schema/core-cache.json.

  python tools/dump_core_specs.py schema/core-cache.json

nwb-roundtrip stores these in every file it writes (under /specifications), beside its own extension, so a reader
needs nothing but the file to know what each field means. Run again when the NWB version written changes.
"""
import json, os, sys, tempfile, warnings
from datetime import datetime, timezone

VERSION = "0.1.0"


def main():
    if len(sys.argv) != 2 or sys.argv[1].startswith("-"):
        print(f"dump_core_specs {VERSION} (nwb-roundtrip)" if "--version" in sys.argv else __doc__)
        return 0 if "--version" in sys.argv else 2
    import h5py, hdmf, pynwb
    from pynwb import NWBHDF5IO, NWBFile
    path = os.path.join(tempfile.mkdtemp(), "empty.nwb")
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        with NWBHDF5IO(path, "w") as io:
            io.write(NWBFile("empty", "empty", datetime(2000, 1, 1, tzinfo=timezone.utc)))
    out = {"madeBy": f"dump_core_specs {VERSION}, pynwb {pynwb.__version__}, hdmf {hdmf.__version__}", "namespaces": {}}
    with h5py.File(path, "r") as f:
        out["nwbVersion"] = f.attrs["nwb_version"]
        for ns in f["specifications"]:
            for version in f["specifications"][ns]:
                g = f["specifications"][ns][version]
                out["namespaces"].setdefault(ns, {})[version] = {k: (g[k][()].decode() if isinstance(g[k][()], bytes) else g[k][()]) for k in g}
    os.remove(path)
    with open(sys.argv[1], "w") as fh:
        json.dump(out, fh, indent=1, sort_keys=True)
    print(f"{out['madeBy']}: NWB {out['nwbVersion']}, {sum(len(v) for n in out['namespaces'].values() for v in n.values())} schema files to {sys.argv[1]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
