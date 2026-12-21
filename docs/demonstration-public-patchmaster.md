# Round-trip demonstration: public PatchMaster and PatchMaster Next files

nwb-roundtrip 0.7.1, Node v25.9.0, 2026-12-19. **6 of 6 identical after the round trip** (23.1 MB in all).

Laboratories' published recordings are in [demonstration-zenodo-patchmaster.md](demonstration-zenodo-patchmaster.md).

Six PatchMaster recordings anyone can download, two of them written by PatchMaster Next, HEKA's current program. They
were found on 2026-12-18. None is in this repository: pyHEKA's is under AGPL-3.0, and we
found no license for the others.

| File | Written by (the file's own version text) | Where it is |
|---|---|---|
| HEKA_Example_File.dat | PatchMaster Next 1.0.0 (`v1.0.0`) | [Modified-EFEL](https://github.com/alexyonk/Modified-EFEL), folder `Updated/MATLAB_Scripts/` |
| FMN_DemoData.dat | PatchMaster Next 1.5.0 (`1.5.0 [Build 1061]`) | [HEKA's PatchMaster Next 1.7.0 installer for the Mac](https://www.heka.com/downloads/software/mac/PATCHMASTER_NEXT_1.7.0_Mac.zip), folder `DemoData`; it can be unpacked without installing |
| DemoData.dat | PatchMaster `v2x90.4 , 22-Oct-2018` | the same installer |
| Evoked_APs.dat | PatchMaster `v2x90.3, 14-Feb-2018` | the same installer |
| 2026-05-19_001.dat | PatchMaster `v2x90.5, 09-Apr-2019` | [pyHEKA](https://github.com/delvendahl/pyHEKA), folder `tests/` |
| DemoV9Bundle.dat | PatchMaster `v1.20, 07-Jul-2004` | [HEKA's PatchMaster demo data](https://www.heka.com/downloads/software/demodata/patchmaster_demodata.zip) |

HEKA's demo data zip also holds an `Evoked_APs.dat`. It is another recording (198,300 bytes), not the one in the table.

For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone
and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. "Identical" means
the two are equal, so the files are the same byte for byte. "In series" is the share of the original's bytes that are
samples of an NWB series; the rest (headers and the like) is carried verbatim.

To repeat it on the same files or your own: `node src/cli.ts verify FILE... --report REPORT.md`. To check a converted file
without this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py and numpy, then
opens the NWB file with pynwb.

| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |
|---|---|---|---|---|---|---|
| HEKA_Example_File.dat | identical | PatchMaster, one `.dat` | 7019304 | 187 | 95.9% | `7be325d373b2ce7d61a0be7b21ca4db6fe536478a0a32f13e3c7604da5f9adb0` |
| FMN_DemoData.dat | identical | PatchMaster, one `.dat` | 12699356 | 852 | 93.6% | `65e08e0219b74c1cc17dfcdee3855145660e9eba68167dcc2943e60ff3604bfb` |
| DemoData.dat | identical | PatchMaster, one `.dat` | 1629340 | 448 | 77.4% | `236537ee038b38d7d639f6f46e03e8df4847502485a9f7880c37c708d39fbcff` |
| Evoked_APs.dat | identical | PatchMaster, one `.dat` | 200396 | 38 | 83.4% | `36a96209a53744635ad0eb92541adb134321882857b31ab86c327e5aa5ffbdf6` |
| 2026-05-19_001.dat | identical | PatchMaster, one `.dat` | 139360 | 20 | 74.6% | `ab91dbf9ecb64c6b15d006a917f61585ff6582e9422b6a4c677fad6d6e120566` |
| DemoV9Bundle.dat | identical | PatchMaster, one `.dat` | 1454824 | 448 | 86.7% | `f4f1564f4fd0b2b43da6517582971ca50a5dde14da86f0e760bab487194b8b38` |

## What this says about PatchMaster Next

The files from PatchMaster Next 1.0.0 and 1.5.0 are read with the layout PatchMaster has from v2x90.3 on, where HEKA
[numbered its format 1000](https://www.heka.com/downloads/software/release_notes/rn_patchmaster_v2x9.html) "to make it compatible with PATCHMASTER NEXT". Versions 1.1 to 1.4
were not run. HEKA's
[support page](https://hbioheka.zendesk.com/hc/en-us/articles/11259964532371-PATCHMASTER-NEXT) speaks of a file format change for data of
versions 1.3 to 1.5.2; its release notes for 1.3, 1.4.1, 1.5.1 and 1.5.2 describe none, and the 1.5.0 file comes back like the others.

**PatchMaster Next 1.6 and later writes another layout.** "To support large data files, the file format had to be changed
slightly" ([release notes for 1.6.0](https://www.heka.com/downloads/software/release_notes/PMNext_1.6.0_ReleaseNotes.pdf)). HEKA says of such data that they "can NOT be opened with
PATCHMASTER software" ([download page](https://www.heka.com/downloads/software/downloads_patchmaster_next.html)), and has
published no description of the layout that we found. The open reader pyHEKA has its own definitions of it. No file of that
kind has been found in public, so there is nothing to check a reader against, and this program recognizes one from the version inside it and
refuses it instead of misreading it.
