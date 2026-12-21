# ADR 2026-12-18-49a8: In current clamp PatchMaster's sRsValue is written as NWB's bridge_balance, as a stated assumption

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18: write the bridge for PatchMaster, and "note the assumption in the nwb file".

## Context

NWB's `CurrentClampSeries` has `bridge_balance` ("Bridge balance, in ohms"). Up to version 0.5.0 it was not written
for PatchMaster: HEKA's notes on the amplifier state (`AmplTreeFile_v9.txt`) hold no field of that name.

The state does hold `sRsValue`, `sRsFraction`, `sRsOn` and `sGSeries`. HEKA's notes name them and define none. Two
things are known from elsewhere:

- HEKA's EPC 10 USB manual (March 2023), on current clamp: "C-fast then becomes a 'negative capacitance' adjustment
  and Rs Comp becomes a 'bridge' adjustment". So the Rs compensation's stored values are the bridge's in current clamp.
- What `sRsValue` is. The first proposal was `sRsValue` x `sRsFraction`. The files say otherwise: in the voltage-clamp
  series looked at with the compensation on (86 traces, two settings, lab recordings), `sRsValue` is
  `sRsFraction` / `sGSeries` to within 0.4 percent (2.011 against 2.015 megohms, 2.057 against 2.065). It is already
  the resistance compensated, the fraction of the series resistance. Multiplying by the fraction again would be wrong.

What has not been seen: a current-clamp recording whose bridge is not 0. The current-clamp series looked at (344
traces) all store `sRsValue` 0 and `sRsFraction` 0, with `sRsOn` set in 306 of them. And no stored value has been
compared with a bridge setting a person wrote down.

## Decision

In a current-clamp series whose amplifier state is stored and valid:

- `sRsOn` set: `bridge_balance` is `sRsValue` as stored, in ohms. It is written only when the value is a finite
  number that is not negative.
- `sRsOn` 0: `bridge_balance` is 0, as `resistance_comp_correction` is 0 in voltage clamp when the compensation is
  off. The dial's value stays in the comments.

The file says this is an assumption, in two places a reader meets: the Device's description, and the `nwbFields`
entry of each series' comments, which gives for `bridge_balance` the stored value used and the sentence
`BRIDGE_ASSUMPTION` (`src/datAmp.ts`). The stored `sRsValue`, `sRsFraction` and `sGSeries` are in the same comments,
so a reader who takes the values otherwise has them.

Nothing is decided here for ABF: no bridge field has been found in either ABF version.

## Consequences

- A reader looking for the bridge of a PatchMaster current-clamp recording finds a number, and finds beside it that
  the number is the tool's reading and not HEKA's statement.
- If the reading is wrong, files made from version 0.5.1 on hold a wrong `bridge_balance`. The check that would show
  it: a current-clamp recording with a bridge set and written down by the person who set it. Until that is done the
  assumption stays stated; when it is done, this ADR is amended with what was found.
- Nothing in the round trip changes: the field is made from the residual's bytes and is no part of the byte map.

## Amendments

- 2026-12-18. Current-clamp recordings with a bridge that is not 0 have now been seen: Tony DeFazio's twelve PNA
  recordings of March 2020. Of their 910 current-clamp series, 890 store `sRsValue` between 3.98 and 13.88 megohms and
  20 store 0. In every one looked at, `sRsFraction` is 0.95 and `sRsValue` is `sRsFraction` / `sGSeries` (0.94988 /
  2.2186e-7 S = 4.2815 megohms, stored 4,281,465 ohms). So in current clamp as in voltage clamp the stored value is
  the fraction of the series resistance, and the bridge written is 95 percent of it. This agrees with the assumption
  and does not settle it: the value has still not been compared with a setting a person wrote down.
- 2026-12-18, later. Tony DeFazio, asked whether 95 percent matches what he set for bridge compensation in March
  2020: "yes". He made those recordings. This is his memory of the setting, not a note written at the time. The
  reading is confirmed on one rig (EPC 10, PatchMaster v2x90.1). From version 0.6.1 the sentence in each file says
  so, and still says that HEKA does not state it and that no other amplifier or PatchMaster version has been checked.
- 2026-12-19. "Confirmed on one rig", above, says too much: the setting is remembered and there is no written note. The words in
  the NWB file are now "Consistent on one rig". HEKA's PatchMaster manual (June 2023) defines the trace's Rs-value as
  "Compensated Series resistance value", which supports the reading; that the amplifier's field of the same name means the same
  is still inferred.
- 2026-12-19, later the same day. A public file has the same relation: HEKA's `FMN_DemoData.dat` (PatchMaster Next 1.5.0, another
  amplifier) holds one bridge value in 84 current-clamp series, equal to sRsFraction / sGSeries. What was set there is not known,
  so the reading is still an assumption. "Every one looked at" above: how many were looked at was not recorded.
