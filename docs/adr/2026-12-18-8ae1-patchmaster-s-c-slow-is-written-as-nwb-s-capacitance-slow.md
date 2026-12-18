# ADR 2026-12-18-8ae1: PatchMaster's C-slow is written as NWB's capacitance_slow

Status: Accepted, 2026-12-18

Decided by Tony DeFazio, 2026-12-18: "C slow is capacitance slow."

## Context

NWB's `VoltageClampSeries` has two fields a slow capacitance could go in: `capacitance_slow` ("Slow capacitance, in
farads") and `whole_cell_capacitance_comp` ("Whole cell capacitance compensation, in farads"). NWB's schema says no
more than that about either.

A PatchMaster file stores one such value with each trace: `TrCSlow`, the C-slow setting of an EPC amplifier, which is
the compensation of the cell's capacitance in whole-cell recording.

Up to version 0.2.0 `TrCSlow` was written as `whole_cell_capacitance_comp` only, and `capacitance_slow` was left out.
The reason given was that NWB's field names follow Axon's amplifiers, where "slow" is a second component of the
pipette's capacitance and "whole cell" is the cell's. That reading of NWB's names was the tool's own; the schema does
not state it.

## Decision

`TrCSlow` is written as `capacitance_slow`, in farads, in every voltage-clamp series whose amplifier state is stored.
A stored 0 is written as 0.

It is still written as `whole_cell_capacitance_comp` as well, with the same value: that field was already in files
made by earlier versions, and C-slow is what an EPC amplifier compensates the whole-cell capacitance with. Whether
the second copy stays was not part of Tony's sentence; it is kept until he says otherwise.

## Consequences

- A reader who looks for PatchMaster's C-slow under the field with the amplifier's own word finds it.
- The same number is in two fields. A reader who takes NWB's names in the Axon sense, and adds `capacitance_fast` and
  `capacitance_slow` to get a pipette capacitance, gets a wrong number from these files. The `comments` of each series
  say which stored value each field is.
- Nothing in the round trip changes: these fields are made from the residual's bytes and are no part of the byte map.
