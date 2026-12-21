# Round-trip demonstration: PatchMaster recordings other laboratories published on Zenodo

nwb-roundtrip 0.7.1, 2026-12-19. 26 recordings: **24 identical after the round trip** (1.53 GB, 4,803 series) **and 2 refused**.

These are recordings made for published work, not demonstration files. Each of the three Zenodo records is under the Creative
Commons Attribution 4.0 license. The first two records are from one laboratory (Schneggenburger's, at EPFL) and the third from
Baylor College of Medicine, so 22 of the 24 that came back are from one laboratory.

| Record | `.dat` files in it | Run here | Identical | Refused |
|---|---|---|---|---|
| Baleisyte, Schneggenburger and Kochubey, "Stimulation of medial amygdala GABA neurons with kinetically different channelrhodopsins yields opposite behavioral outcomes", [10.5281/zenodo.4311847](https://doi.org/10.5281/zenodo.4311847) | 66 | 12 | 12 | 0 |
| Vickers and five others, "LTP of inhibition at PV interneuron output synapses requires developmental BMP signaling", [10.5281/zenodo.3827171](https://doi.org/10.5281/zenodo.3827171) | 89 | 12 | 10 | 2 |
| Jiang and McKinney, "Raw recordings for electrophysiological characterization of CNO-DREADD mediated responses in noradrenergic locus coeruleus (LC) neurons from lines RR1(P), RR2(P), and RC::FPDi (P)", [10.5281/zenodo.5794197](https://doi.org/10.5281/zenodo.5794197) | 13 | 2 | 2 | 0 |

**How they were chosen,** before any was run: the `.dat` files of a record were sorted by size, and files evenly spaced in that
order were taken, the smallest and the largest among them. To limit the download, files over 120 MB were left out for the Vickers
record, and over 260 MB for the Jiang and McKinney record. Every file chosen was run, and each was compared with the checksum Zenodo publishes before it was run.

**The refused files** are `.dat` files PatchMaster left unbundled: what says where each sample is was in separate files beside them
(`.pul` and others), and the Zenodo record does not hold those. Nothing in the `.dat` says what its samples are, so the program
refuses it and says why.

| Refused | Record | Bytes | SHA-256 |
|---|---|---|---|
| Nov2317B.dat | 3827171 | 5256 | `8c18b3eeeeba3f345cadac948c5fcbf98664a812ca6ac50f86f4dc2cac6789b4` |
| Jan0914A.dat | 3827171 | 115880344 | `ff610917337ab834d693f899424074aabb5c0864da93eae870e97a8578649edb` |

**What this shows and does not.** The bytes come back. The samples in SI units were compared with the smallest and
largest value PatchMaster stored for each trace (`tools/scale_check.py`): 4,800 of the 4,803 series have them, and 3 of
`Nov2317A.dat` do not. They were not compared with another program's reading.

**The rig's clock was wrong in one record.** All twelve files of record 4311847 hold times on 2006-01-01, between 01:36 and 07:41,
though their names are dates of 2020 and 2021. The times are written as stored. In the other twelve the date is the one in
the file's name.

The PatchMaster versions the files name: `v2x65, 19-Dec-2011` (12); `v2x67, 09-May-2012` (4); `v2x73.2, 15-Jul-2014` (4); `v2x90.2, 22-Nov-2016` (4); `v2x90.5, 09-Apr-2019` (2).

To repeat it: `node src/cli.ts verify FILE... --report REPORT.md`. The columns are explained in
[demonstration-public-patchmaster.md](demonstration-public-patchmaster.md).

## Zenodo record 4311847

| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |
|---|---|---|---|---|---|---|
| Jan2821C.dat | identical | PatchMaster, one `.dat` | 9181880 | 19 | 99.6% | `0b14eabf7a048a16204f6789f0999dba8ee0343cec2040a043ec16591498bdcd` |
| Jan2821G.dat | identical | PatchMaster, one `.dat` | 21816184 | 25 | 98.8% | `d7dcd00b94962e79548fa74a8e47a99a7468337e98d7d538ec6cb2b0b17241ea` |
| Feb0521F.dat | identical | PatchMaster, one `.dat` | 24816184 | 25 | 98.9% | `d61e830510787d7e2fb02f88a245112cffefe048396bdab8c5899562cd899c95` |
| Apr2121B.dat | identical | PatchMaster, one `.dat` | 29595200 | 23 | 98.5% | `c42a115dc55fbe2e916b37ae03fb4c7f4eb37b5a69da6dfb4f85c775423ffa75` |
| Sep2420I.dat | identical | PatchMaster, one `.dat` | 30873280 | 35 | 99.6% | `1eed96204c0336fb89a451c172f5e24b0e900a9b6326d8933e0c8ee1c75a98b2` |
| Mar1121B.dat | identical | PatchMaster, one `.dat` | 32809064 | 25 | 98.6% | `d3a6a35769e29c3545bcf754403adea0a8b9b13cf23d6eaa743aff6934d9c3b0` |
| Feb0521A.dat | identical | PatchMaster, one `.dat` | 35022760 | 27 | 98.6% | `322e53df4130e1a0e57152d30d4a85b16e9167b9bc3f953014ae2832bacd6b2d` |
| Apr2021B.dat | identical | PatchMaster, one `.dat` | 38801944 | 25 | 98.3% | `7edb0090bb8ede6f12ca057a9c73ffe862d07dbf45641849ef5da5f1fe8100dd` |
| Apr2121C.dat | identical | PatchMaster, one `.dat` | 39801776 | 25 | 98.3% | `fab280616a88ad21f6ba3dcaf217f5e2d73ed71a1c37d1246327b3909e930daa` |
| Apr2221C.dat | identical | PatchMaster, one `.dat` | 42015808 | 27 | 98.4% | `5467923fc0ca8d83a5fbd83d518066ecd7172d3f8c35fe31eada6bf89007e8a4` |
| Apr1621D.dat | identical | PatchMaster, one `.dat` | 48443536 | 31 | 98.6% | `443bfadcb92c046a61172b9afce693b26263e0239f936037f0c1ff8476c3b823` |
| Feb0821D.dat | identical | PatchMaster, one `.dat` | 72635536 | 33 | 98.2% | `c091d3178cfc1dc74f1f9718c401b87aa8aeca2de16f4894ad6235a5c823c7b7` |

## Zenodo record 3827171

| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |
|---|---|---|---|---|---|---|
| 2017_12_18B.dat | identical | PatchMaster, one `.dat` | 13707848 | 630 | 97.0% | `8ff7a05028cb830b40aedfda2185460d13314190e147951e04d901c5dc54166e` |
| Oct1215A.dat | identical | PatchMaster, one `.dat` | 28299252 | 156 | 99.4% | `7c211ecd94b9ecda93c0a85a96149e15d82cabdadf4b0f452b37f84b3fdefa5c` |
| W2019_04_26A.dat | identical | PatchMaster, one `.dat` | 45733940 | 328 | 99.4% | `499a424de4a09dd868a911092e40f14e2cec65e29d62dcc6b692dff3d172304b` |
| Jan0914B.dat | identical | PatchMaster, one `.dat` | 51714616 | 264 | 99.5% | `be775b3b998a18ef1b419de5d7f6ad76793ded2230c10aacc922f4e2de05ca41` |
| W2019_07_07B.dat | identical | PatchMaster, one `.dat` | 64148980 | 428 | 99.4% | `4cec5216e4bab08d6a148e37a157d23154b402d9e31b516c0867bfaa2e9ae0b4` |
| W2019_02_12B.dat | identical | PatchMaster, one `.dat` | 71796868 | 450 | 99.4% | `ca3bc45b45df755c84bf8d71f6bd9c6e3e2dc144356a067fe757395a387b16e0` |
| W2019_07_07A.dat | identical | PatchMaster, one `.dat` | 82621288 | 514 | 99.4% | `aae16075a5ac83448ab540c1e68a3cd479b6bdab617625ff01b5088bccc31ed0` |
| Nov1113A.dat | identical | PatchMaster, one `.dat` | 84774256 | 168 | 99.5% | `183f07a426c7bb673cea1e587ba6b33fa411d006f62421a967a2dbd33048a76f` |
| Mar0314A.dat | identical | PatchMaster, one `.dat` | 93234540 | 386 | 99.4% | `bf8fe2140bf926e6ca097630708f0bf938359bc17c9dd89bf2bea69c9963dde3` |
| Nov2317A.dat | identical | PatchMaster, one `.dat` | 99935572 | 514 | 99.6% | `e8cfca2fb35386f0852e43883cc1426cf7044013abfa3d087a1e2e4ac63855b3` |

## Zenodo record 5794197

| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |
|---|---|---|---|---|---|---|
| 171128s2continuousCNO.dat | identical | PatchMaster, one `.dat` | 216201780 | 330 | 91.6% | `b9d648d75783ad255de03270c96641a7ccf8f0bab04f96c71da9c03cb02ede42` |
| 171108s2continuousCNO.dat | identical | PatchMaster, one `.dat` | 252195820 | 315 | 74.9% | `0c5b851c88b901f5145afe881b8e686e76c9b0d1fab0f050719ca6dc419cccef` |
