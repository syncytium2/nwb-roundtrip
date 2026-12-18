# Round-trip demonstration: public PatchMaster and PatchMaster Next files

Six PatchMaster recordings anyone can download, two of them written by PatchMaster Next, HEKA's current program. They
were found on 2026-12-18. None is in this repository: no source states a license that allows copying them here.

| File | Written by (the file's own version text) | Where it is |
|---|---|---|
| HEKA_Example_File.dat | PatchMaster Next 1.0.0 (`v1.0.0`) | github.com/alexyonk/Modified-EFEL, `Updated/MATLAB_Scripts/` |
| FMN_DemoData.dat | PatchMaster Next 1.5.0 (`1.5.0 [Build 1061]`) | HEKA's PatchMaster Next 1.7.0 installer for the Mac (heka.com downloads), folder `DemoData` |
| DemoData.dat | PatchMaster `v2x90.4 , 22-Oct-2018` | the same installer |
| Evoked_APs.dat | PatchMaster `v2x90.3, 14-Feb-2018` | the same installer |
| 2026-05-19_001.dat | PatchMaster `v2x90.5, 09-Apr-2019` | github.com/delvendahl/pyHEKA, `tests/` |
| DemoV9Bundle.dat | PatchMaster `v1.20, 07-Jul-2004` | HEKA's PatchMaster demo data (heka.com downloads, `patchmaster_demodata.zip`) |

PatchMaster Next 1.0 to 1.5 writes the same layout as PatchMaster from v2x90.3 on; only the version text differs.
**PatchMaster Next 1.6 and later writes another layout** (HEKA: such data "can NOT be opened with PATCHMASTER
software"). No file of that kind has been found in public, HEKA has published no description of it, and this program
refuses one by name instead of misreading it.

nwb-roundtrip 0.6.2, Node v24.22.2, 2026-12-18. **6 of 6 identical after the round trip** (23.1 MB in all).

For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone
and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. "Identical" means
the two are equal, so the files are the same byte for byte. "In series" is the share of the original's bytes that are
samples of an NWB series any NWB reader sees; the rest (headers and the like) is carried verbatim.

To repeat it on the same files or your own: `nwb-roundtrip verify FILE... --report REPORT.md`. To check a converted file without
this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py alone.

| File | Format | Bytes | Series | In series | SHA-256 of the original | Rebuilt from the NWB file |
|---|---|---|---|---|---|---|
| HEKA_Example_File.dat | patchmaster-bundle | 7019304 | 187 | 95.9% | `7be325d373b2ce7d61a0be7b21ca4db6fe536478a0a32f13e3c7604da5f9adb0` | identical |
| FMN_DemoData.dat | patchmaster-bundle | 12699356 | 852 | 93.6% | `65e08e0219b74c1cc17dfcdee3855145660e9eba68167dcc2943e60ff3604bfb` | identical |
| DemoData.dat | patchmaster-bundle | 1629340 | 448 | 77.4% | `236537ee038b38d7d639f6f46e03e8df4847502485a9f7880c37c708d39fbcff` | identical |
| Evoked_APs.dat | patchmaster-bundle | 200396 | 38 | 83.4% | `36a96209a53744635ad0eb92541adb134321882857b31ab86c327e5aa5ffbdf6` | identical |
| 2026-05-19_001.dat | patchmaster-bundle | 139360 | 20 | 74.6% | `ab91dbf9ecb64c6b15d006a917f61585ff6582e9422b6a4c677fad6d6e120566` | identical |
| DemoV9Bundle.dat | patchmaster-bundle | 1454824 | 448 | 86.7% | `f4f1564f4fd0b2b43da6517582971ca50a5dde14da86f0e760bab487194b8b38` | identical |
