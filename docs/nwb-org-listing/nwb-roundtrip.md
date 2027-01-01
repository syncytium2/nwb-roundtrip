---
title: "nwb-roundtrip"
description: "Converts patch-clamp recordings (HEKA PatchMaster .dat, Axon .abf) to NWB and back. The file converted back is byte for byte the original."
category: "icephys"
image: "/images/tools/nwb-roundtrip/nwb-roundtrip-logo.png"
source_url: "https://github.com/syncytium2/nwb-roundtrip"
docs_url: "https://github.com/syncytium2/nwb-roundtrip#readme"
weight: 190
---

## Description

nwb-roundtrip converts patch-clamp recordings from HEKA PatchMaster (`.dat`) and Axon (`.abf`) to NWB, and keeps the whole original inside the NWB file. Converting the NWB file back gives the original, byte for byte. Each conversion is checked that way before it is reported as done: the original is rebuilt from the NWB file just written and compared.

It runs from the command line (Node 24 or later), from Python through a small wrapper, or in the browser at [nwb-roundtrip.tonydefazio.com](https://nwb-roundtrip.tonydefazio.com), where the recording stays on your computer.

It reads ABF 1 and 2, and PatchMaster files up to PatchMaster Next 1.5; later versions of PatchMaster Next use another layout and are refused. The project is public and early, and no one outside it has reviewed it yet. The README lists what has been tested, on which files, and what has not.

Developed by [Tony DeFazio](https://github.com/syncytium2). Free and open source (BSD 3-Clause).

## NWB Integration

- Writes each recorded channel of each sweep as a series that PyNWB opens: `VoltageClampSeries` or `CurrentClampSeries` for a patch-clamp recording. For ABF step protocols, the command is written as a stimulus series too
- Uses an extension, `ndx-roundtrip`, for the rest of the original file and for amplifier settings that NWB core has no field for. Its definition is stored in every file it writes
- Writes into each NWB file the instructions and a short Python script for rebuilding the original without this tool
- Asks for what a recording does not hold, such as its time zone, and does not guess
- Exports ABF files from the patch-clamp recordings in other NWB files, for analysis programs that read ABF. These are new files, not originals, and say so

Convert a recording, then get the original back:

```bash
git clone https://github.com/syncytium2/nwb-roundtrip.git
cd nwb-roundtrip
npm install
node src/cli.ts convert cell.dat --time-zone America/New_York
node src/cli.ts restore cell.nwb -o copy.dat
```

## Resources

- [Try it in the browser](https://nwb-roundtrip.tonydefazio.com)
- [Documentation](https://github.com/syncytium2/nwb-roundtrip#readme)
- [What was tested, and how](https://github.com/syncytium2/nwb-roundtrip/blob/main/docs/validation.md)
- [Source Code](https://github.com/syncytium2/nwb-roundtrip)
