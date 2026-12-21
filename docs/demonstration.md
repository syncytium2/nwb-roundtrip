# Round-trip demonstration

nwb-roundtrip 0.7.1, Node v25.9.0, 2026-12-21. **85 of 85 identical after the round trip** (274.5 MB in all).

For each file: it was converted to NWB and the NWB file closed; the original was then rebuilt from the NWB file alone
and written to disk; the SHA-256 of the rebuilt file was compared with the SHA-256 of the original. "Identical" means
the two are equal, so the files are the same byte for byte. "In series" is the share of the original's bytes that are
samples of an NWB series; the rest (headers and the like) is carried verbatim.

To repeat it on the same files or your own: `node src/cli.ts verify FILE... --report REPORT.md`. To check a converted file
without this program: `python tools/restore_check.py FILE.nwb ORIGINAL` rebuilds the original with h5py and numpy, then
opens the NWB file with pynwb.

| File | Rebuilt from the NWB file | Format | Bytes | NWB series | In series | SHA-256 of the original |
|---|---|---|---|---|---|---|
| simulated-gnrh.dat | identical | PatchMaster, one `.dat` | 629494 | 19 | 96.6% | `cbc37b45919276a76f3edb0bdc393f62d86c64754ffe0e699d994cfaffc12455` |
| simulated-lp.dat | identical | PatchMaster, one `.dat` | 248376 | 2 | 96.6% | `d710b0c16cd3f59047d926ab0cdd94d8ae38d6efa1e98c878e42b846952f9aca` |
| 05210017_vc_abf1.abf | identical | ABF 1 | 1448960 | 12 | 99.4% | `417cc985caac74ab6e4a3374cde9e172dada602b6cf1b02fc472c3a5dd03f8f8` |
| 130618-1-12.abf | identical | ABF 1 | 302048 | 3 | 99.3% | `e0199b3fe26f54ab07c7635d43bda6ddcbe257bf75454f9fc6062cb4fc82d4f3` |
| 14o08011_ic_pair.abf | identical | ABF 2 | 7205376 | 6 | 99.9% | `abe426dda19cbed384e99b65fe1434e5fd3a4fcdd420598e8117beb7bd7e2144` |
| 14o16001_vc_pair_step.abf | identical | ABF 2 | 2086912 | 26 | 99.7% | `f09e2cc56efa3eafcfaba765bbd4e545585343e8ebc3b5d218577fd5f34779d2` |
| 16d05007_vc_tags.abf | identical | ABF 2 | 14967808 | 187 | 99.9% | `fd80724d2d63da60c0ffbea02ad2b8037c2fb8b30c2d9cca4e4558d3d31cfd57` |
| 16d22006_kim_gapfree.abf | identical | ABF 2 | 1936896 | 2 | 99.7% | `655107816842a04e9f11a580f8971fb009020d18abed5fc127974b664eddb0cd` |
| 171116sh_0011.abf | identical | ABF 2 | 407552 | 20 | 98.1% | `19836cf43719e9004419d69f9a4a4e6dc35e4044720fea5da8e6fea49fbed70e` |
| 171116sh_0012.abf | identical | ABF 2 | 987648 | 7 | 99.2% | `575ec1070a4b2c1109abe2393158bdea138d6e33cc3d8161510e691e48324b2a` |
| 171116sh_0013.abf | identical | ABF 2 | 527360 | 13 | 98.6% | `97cc2ccedcf0fddfff30e887732612467ddc4e1635834ec0f68f371492c72704` |
| 171116sh_0014.abf | identical | ABF 2 | 247296 | 50 | 97.0% | `eed0d69d19b760745f506b78447e5a56a57d7df986a115a6c46f7da758a15eb5` |
| 171116sh_0015-ATFwaveform.abf | identical | ABF 2 | 807424 | 3 | 74.3% | `77520eb300da5250aa889a3b23a057a98f20c360c00057ffd01720f1015eded9` |
| 171116sh_0015.abf | identical | ABF 2 | 807424 | 3 | 74.3% | `2bed48ffb788917f90d33e173c52bc16b920d853d5309657c1d785fc19826cac` |
| 171116sh_0016.abf | identical | ABF 2 | 447488 | 11 | 98.3% | `b9a74742692a098b34c558261cd65e7780298c411ec0c360d69b9cbd42f11b83` |
| 171116sh_0017.abf | identical | ABF 2 | 807424 | 3 | 74.3% | `ace7057cac494f7b50552f9c520ee125e4f3f74e1eee5fa060b2014c2330e98a` |
| 171116sh_0018.abf | identical | ABF 2 | 2047488 | 17 | 99.6% | `9042a1162d18a47fbbe83ea1c0817142d3ae21f6f6060195ff18d35358f6e8c7` |
| 171116sh_0019.abf | identical | ABF 2 | 2647552 | 22 | 99.7% | `6cca9de3bceb5968109a2a3e5d284daa14430e1d7d94f5437cfdf02bb3e21a66` |
| 171116sh_0020.abf | identical | ABF 2 | 2807296 | 7 | 99.7% | `f558caec12d210a1d61ef5c10c5be521fcb776fa791e8fa35841244a4e2c40a6` |
| 171116sh_0020_saved.abf | identical | ABF 1 | 2802176 | 7 | 99.9% | `7ad837a6d27a411cd4848c7325a15a5ab5cb7d2ee84a8eda2111b810e3c32342` |
| 171117_HFMixFRET.abf | identical | ABF 2 | 6448128 | 52 | 99.9% | `ab9201cc2dc5abcdab4baf8a1a2229afa48bebe76abb44e651a9cff0d30b29a6` |
| 17o05024_vc_steps.abf | identical | ABF 2 | 987648 | 7 | 99.2% | `4375eb736efe3eb58b141f2e43c715fb109f7fad76398ebf4d9fc90affe07a9f` |
| 17o05026_vc_stim.abf | identical | ABF 2 | 3207168 | 8 | 99.8% | `160dc1e34acac6c282168c8f7f92264227a708e44fb3ccd4fe6c0ad8f0a7eca3` |
| 17o05027_ic_ramp.abf | identical | ABF 2 | 87552 | 2 | 91.4% | `2091b84556502965203c926ee12b38db1e361507d0a062b52b98b3687a9d4955` |
| 17o05028_ic_steps.abf | identical | ABF 2 | 1927168 | 16 | 99.6% | `bdc19f4504963602513d6bdab54a98b5d032ad0140be4583044b007852c92239` |
| 180415_aaron_temp.abf | identical | ABF 2 | 406528 | 2 | 98.4% | `057796e67ba484c0f6d0c33d115526137bd35108de69df8478e3622f41f796e8` |
| 18425108.abf | identical | ABF 2 | 1020416 | 2 | 98.0% | `6ec251d896d05846b46a4adee2b2ac5e3564e069bf41cf7584ce218c7bfe2748` |
| 18425108_abf1.abf | identical | ABF 1 | 1006600 | 2 | 99.3% | `87c9d54e813a7f369cc4ee7f8be7f4d32ec58d3d8dbd7108047a712d3ee678a6` |
| 18702001-biphasicTrain.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `4d5321396e7234d21070b59bd6a086011800b504530d3c56c6d7ae9672ccfa34` |
| 18702001-cosTrain.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `aded07fe61205aab0dcb0f7a6a64746199773f100a4a60c031860789e3570090` |
| 18702001-pulseTrain.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `1275e97bba9882c517131ffb013db28b4509043efd3661f066db8668fae22e02` |
| 18702001-ramp.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `bd821eab15228f3f2c7185b29160aebfe9d26920dc665b751ccb3a9f99258f86` |
| 18702001-step.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `3a8cb8f2beda0e1c68c86530e5b813780395b731acd6d0000ef993239dc7b7fd` |
| 18702001-triangleTrain.abf | identical | ABF 2 | 247296 | 6 | 97.0% | `1eed5b029d8acc3fcdb50704477f002a65279d6c0fcd4c817060f93938301861` |
| 18711001.abf | identical | ABF 2 | 1807360 | 30 | 99.6% | `a8b6b406e245d4e92d1936803c569b1e7f039899cc21bb240bc2b8385083bad4` |
| 18713001.abf | identical | ABF 2 | 1807360 | 30 | 99.6% | `739f08dad6db6494120d17b6d688737c2158fd800d8c52e8f399ce98e4b204f7` |
| 18807005.abf | identical | ABF 2 | 87552 | 2 | 91.4% | `6be59abba308d991bcb0e1e65e9925c0d9718328c3f151f4865a50d7719a1f00` |
| 18808025.abf | identical | ABF 2 | 967168 | 40 | 99.3% | `ae271bb73a6ba547a4ec99736fbb40d2c2e38ea551c0a9d63071940f20ee8e51` |
| 190619B_0003.abf | identical | ABF 1 | 1234432 | 20 | 99.3% | `2e4720329fd0e48f37c84f7692098f2a4542630a2e3ec5934cbd8e6774dca659` |
| 19122043.abf | identical | ABF 1 | 6615552 | 64 | 99.9% | `b0aefef7040a915f584b1d3bfa60ca42032e10c745fbe554d44313c7ae05ec42` |
| 19212027.abf | identical | ABF 2 | 5286912 | 24 | 99.9% | `702e907d6efeec028e055e971cec517f46570099bdb1eafd9ed4840e4c102805` |
| 2015_09_10_0001.abf | identical | ABF 2 | 755200 | 39 | 99.2% | `85f3af981504bd166f4adb3d00f73cd904cba3be44a5429f755f6a39f371c266` |
| 2018_04_13_0016a_original.abf | identical | ABF 2 | 9886208 | 104 | 99.9% | `e4642cae8b88f36b0725f0ac8167892f82d888db5f381a998bf1f81e770b18d3` |
| 2018_04_13_0016b_modified.abf | identical | ABF 2 | 18246144 | 96 | 100.0% | `5fa43ec8b2b74d4c8c76c9b8d8c5745c0ba44b6ce0fc7130045b78c20a362d72` |
| 2018_05_08_0028-IC-VC-pair.abf | identical | ABF 2 | 8007168 | 40 | 99.9% | `f1283541d324b0500c25f56a01b6e00820682cdb32d06fc0b6c7dce01f1c5b6f` |
| 2018_08_23_0009.abf | identical | ABF 2 | 967168 | 40 | 99.3% | `f2fbf8cbf79943b10120d1c993bf653f979be6e43051de04dc0c0e6790741445` |
| 2018_11_16_sh_0006.abf | identical | ABF 2 | 247808 | 60 | 96.8% | `eac7d35cf4fb0275436a188dfec0efff1d264ba06b2ecd2e015e54fe4b59ea64` |
| 2018_12_09_pCLAMP11_0001.abf | identical | ABF 2 | 60416 | 10 | 66.2% | `835ecd5f5b7be5d5d73297fa0a213ab5624b7b07b4df6f485a6678feea1599f4` |
| 2018_12_15_0000.abf | identical | ABF 2 | 180224 | 40 | 88.8% | `71842c1c41e844d075124b8bc536f42260386374e6e812eb3e07b3059871a11a` |
| 2019_05_02_DIC2_0011.abf | identical | ABF 2 | 2407424 | 6 | 99.7% | `927a799adb92db29f56785130af9bc3638c935518acd5a5c96340e50b00b9cef` |
| 2019_07_24_0055_fsi.abf | identical | ABF 2 | 2047488 | 17 | 99.6% | `4666e82da3e0cc33b579fea285901a7f48b54a8c0cb8143b9c539d65172709b6` |
| 2020_03_02_0000.abf | identical | ABF 2 | 1300480 | 32 | 98.4% | `a6c3c6ef77b90ff48059811ca1b0f008152c72b5b1f1f161871d16e4df9d109e` |
| 2020_06_16_0000.abf | identical | ABF 2 | 185856 | 3 | 96.4% | `666ad70316f372855a5133e34faaefedb7b757c94748f46b6f94393321088cc7` |
| 2020_06_16_0001.abf | identical | ABF 2 | 72704 | 2 | 91.0% | `2e9c4282e706a678462b04e6319bc4c0aa852e80ceb50ffa9a0b25511e9d6708` |
| 2020_07_29_0062.abf | identical | ABF 2 | 756736 | 2 | 97.4% | `eec479744472c5568405ed4fd68b3bbd640a3d923322d6f961f8fb73715fbbba` |
| DM1_0000.abf | identical | ABF 2 | 608256 | 14 | 96.7% | `3248e213aa762573c83fa019ef6e5793904d717744fc05ce2acfe3822b583b4a` |
| DM1_0001.abf | identical | ABF 2 | 608256 | 14 | 96.7% | `57ef82aa7b6e553ee6b08bcd461e33a33ebaa933120c3fef74c2635a1986b982` |
| DM1_0002.abf | identical | ABF 2 | 1700352 | 14 | 98.8% | `530f5090202a4e1ab4475ad738724d2a94c9826679e87f7905e77470816b2f39` |
| DM1_0003.abf | identical | ABF 2 | 1700352 | 14 | 98.8% | `9f1a4d07a18f1e06833b78408f9e0d694a85878b8cc8d130d4b774b211a680c9` |
| File_axon_1.abf | identical | ABF 2 | 3830272 | 1 | 99.9% | `8e4225e7b914067266954fe3a6af4c36d0c593cd6e34e4a215b6617b3783c5bc` |
| File_axon_2.abf | identical | ABF 1 | 2408960 | 1 | 99.6% | `f540509e4d9ac7f27e32a846acf6c0d785044e60f096e935175645683bf69044` |
| File_axon_3.abf | identical | ABF 1 | 421888 | 10 | 97.9% | `5e85be637fb5d62a4a2400fad0ba36bcf09cecf999ad72f42fd0cc137bd726fd` |
| File_axon_4.abf | identical | ABF 2 | 4358144 | 1 | 99.9% | `15f99600326f156047757233cd412344ce87aad65658b7ce2dc36dd3acd8110d` |
| File_axon_5.abf | identical | ABF 2 | 366592 | 9 | 98.2% | `bfcf4434ef686fb8ab3d40db4405f2dc9bcbe6649158ff55760de57a43043174` |
| File_axon_6.abf | identical | ABF 2 | 2566144 | 64 | 99.8% | `3776282a5ffedd4dd40936c0e3bc3813cdd4ae080dc30d2b7b71efe574faf9f6` |
| File_axon_7.abf | identical | ABF 2 | 82944 | 12 | 93.5% | `ca2e97734e7a7c30f110b7628b33867cfa09f5de96d4962aff317418a577df35` |
| H19_29_150_11_21_01_0011.abf | identical | ABF 2 | 5207552 | 4 | 99.9% | `2f40b51eb6725aa79b8b55ea359b41cb734b536c18af0c31b2019817976fd57b` |
| abf1_with_tags.abf | identical | ABF 1 | 36008960 | 1 | 100.0% | `21710bb6814adc7f39a9851ab629184b6937d1cb5f9fe384f540c5d41d81ba10` |
| ch121219_1_0001.abf | identical | ABF 2 | 33007104 | 2 | 100.0% | `99fd6b9da6d848a4cc7a1ebf0e61101f1d257d0da247261adaf9a967feb60895` |
| f1.abf | identical | ABF 1 | 4008960 | 40 | 99.8% | `cd4f79a69ba28ebbceea5eb8317d4d0ee021bca86fe1810a96ef71e217d393b9` |
| f1_saved.abf | identical | ABF 1 | 1002496 | 10 | 99.8% | `e4eef5ac87c18422a5b2248d935d13104ba5b9d74f30609cfa06841b2c49d1ec` |
| invalidDate-abf1.abf | identical | ABF 1 | 242176 | 50 | 99.1% | `8c74d9941b5427e0cdd08fe3df8503043d11a64c854821d96d7db37cd3a242f7` |
| invalidDate-abf2.abf | identical | ABF 2 | 247296 | 50 | 97.0% | `90cc350a15e715be5194c9e27fa12292d5f40dbe3762b79483aed922517624be` |
| model_vc_ramp.abf | identical | ABF 2 | 247296 | 50 | 97.0% | `726d683d5e3aafd83452ad2d70e9287e5be331e648ebab2fe945bb8851d18dda` |
| model_vc_step.abf | identical | ABF 2 | 407552 | 20 | 98.1% | `8ab03d41f0446ab5946c95defc9e8b149e734497b1e65f76eb4a38ab4ecff517` |
| multichannelAbf1WithTags.abf | identical | ABF 1 | 1244288 | 374 | 99.4% | `d74c7882db093a8f79a194385667f35b6a1ea5e5686fd89aee475399d636493a` |
| opto_aps_bad_units.abf | identical | ABF 2 | 2407424 | 3 | 99.7% | `f80a6e70d1988125942fcfbbb91c391f01c289a342c49a75166bfa0856171e71` |
| opto_aps_good_units.abf | identical | ABF 2 | 2407424 | 3 | 99.7% | `06c2c85fd647e713ce23ee143bb8001339caaf4dce4bb59bd6d28ddc000e4087` |
| pclamp11_4ch.abf | identical | ABF 2 | 339968 | 40 | 94.1% | `0976239ac1fb68b342713ce3db95aa93ae366aa1b0a9360e892e4ac47ae0bfbb` |
| pclamp11_4ch_abf1.abf | identical | ABF 1 | 326224 | 40 | 98.1% | `5cfe7bfe5aa544c20317b18011d01cbc398283baecbff38e6f0bd4b5f2ee962f` |
| sample trace_0054.abf | identical | ABF 1 | 4468192 | 1 | 99.8% | `f4db9276cff343e5c1a57fbf15347a5f69721b5833cfa4ad8b6b2092c5c0a0e7` |
| sine sweep magnitude 20.abf | identical | ABF 2 | 404480 | 1 | 98.9% | `8946d33c409b6ec616a05e052cde6d1c1690b72a95bb76f3be8c5900b29ea5c9` |
| test_0001.abf | identical | ABF 2 | 419840 | 16 | 98.3% | `79247a6632b0cb9c66d1ff2159665d7a9d88d7bb67d2d4690daaf5c14205c114` |
| user-list-durations.abf | identical | ABF 2 | 1244672 | 6 | 99.5% | `55179aeff998ee454af9e8e83e318b4e29e0c53d9281b934b0568fa91e52277a` |
| vc_drug_memtest.abf | identical | ABF 2 | 38570496 | 482 | 100.0% | `380af751a72eb9a32b1430b3f23ef2f24144b880a10470388bde0d18e8092188` |
