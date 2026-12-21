# Round-trip demonstration: twelve GnRH-neuron recordings of March 2020 (PatchMaster)

Twelve whole-cell recordings of GnRH neurons made by Tony DeFazio on 2020-03-11 to 2020-03-13 with an EPC 10 and
PatchMaster v2x90.1: voltage clamp and current clamp in the same files (action potentials, synaptic potentials,
potassium currents). They are named here with his permission (2026-12-18). The recordings themselves are not in this
repository. In his folders the same twelve appear as 26 files, some under a second name; one copy of each is listed.

Beyond the round trip below: each NWB file validates with `pynwb-validate` (no errors, 12 of 12), and each was rebuilt
by the script it carries, run alone (`tools/recipe_check.py`: 12 of 12 identical).

nwb-roundtrip 0.6.0, Node v24.22.2, 2026-12-18. **12 of 12 identical after the round trip** (263.0 MB in all).

For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone
and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. "Identical" means
the two are equal, so the files are the same byte for byte. "In series" is the share of the original's bytes that are
samples of an NWB series; the rest (headers and the like) is carried verbatim.

To repeat it on the same files or your own: `node src/cli.ts verify FILE... --report REPORT.md`. To check a converted file without
this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py and numpy.

| File | Format | Bytes | NWB series | In series | SHA-256 of the original | Rebuilt from the NWB file |
|---|---|---|---|---|---|---|
| 20200311a.dat | PatchMaster, one `.dat` | 21363704 | 1315 | 94.4% | `f11ac59be1d34a5820654faea5d59c21e07f80f2c243d6161aa7dc99f8b2797e` | identical |
| 20200311b.dat | PatchMaster, one `.dat` | 14281247 | 983 | 93.8% | `63ceeecfb863c55911a937459203513770cd37e6ddecd686d2f0e57c7796b270` | identical |
| 20200311c.dat | PatchMaster, one `.dat` | 30761684 | 2006 | 94.1% | `3f638f13d6207e56047764392dae6bd0b51bf6b2f108a274e63a18b0bed54ac7` | identical |
| 20200312c.dat | PatchMaster, one `.dat` | 33585571 | 1998 | 94.7% | `5e3b311232fb063b205802dbaa288ff17899d491cf105fafc856d5f4d2c9dfbe` | identical |
| 20200312g.dat | PatchMaster, one `.dat` | 25800983 | 1455 | 95.0% | `be6037277e903e5093d8f41a1161faf893b3900f4c14f14f64bbbf2e8d6eccfe` | identical |
| 20200313c.dat | PatchMaster, one `.dat` | 41618301 | 1849 | 96.0% | `a4e1d87eacc588d0b7f406c6d69c530dc77d0e6b4ea9bc9d38d94988193e8e20` | identical |
| 20200313f.dat | PatchMaster, one `.dat` | 31249039 | 1538 | 95.5% | `32d89640cff2c81fec60b14d8802daf39132f15a08478548d81f0e087e96985a` | identical |
| 20200311d.dat | PatchMaster, one `.dat` | 11099138 | 830 | 93.4% | `6c6475cfa1b6803e5bfd88250bb1cf6ea0f3067c32357ce64a9e1d7df068cec4` | identical |
| 20200311e.dat | PatchMaster, one `.dat` | 15929690 | 1096 | 93.9% | `ac798c777a58cfa4015eb3ab7dc4661a20ebab51cc52875472d8b82c03485b8f` | identical |
| 20200311f.dat | PatchMaster, one `.dat` | 12435965 | 1006 | 92.9% | `320198c41c0ee30b095e5f5ebd085024b04066c1dc76e9171e7678078b4c318e` | identical |
| 20200312d.dat | PatchMaster, one `.dat` | 9492665 | 645 | 93.9% | `7f151c5619c42ebe7912e5052b4590952ab35004f2cc2de56a46f60a9e8efc85` | identical |
| 20200312e.dat | PatchMaster, one `.dat` | 15411231 | 970 | 94.6% | `4005455d36a149bb22897a258c057a1aeea6178ecf50614c3ee00d4748c33f2c` | identical |
