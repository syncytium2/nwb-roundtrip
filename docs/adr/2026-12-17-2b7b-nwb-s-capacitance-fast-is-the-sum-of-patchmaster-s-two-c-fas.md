# ADR 2026-12-17-2b7b: NWB's capacitance_fast is the sum of PatchMaster's two C-fast amplitudes

Status: Accepted, 2026-12-17

Decided by Tony DeFazio, 2026-12-17.

## Context

NWB's `VoltageClampSeries` has one field for fast capacitance compensation: `capacitance_fast`, in farads. A
PatchMaster file stores three values in each amplifier state: `sCFastAmp1`, `sCFastAmp2` and `sCFastTau` (HEKA's
`AmplTreeFile_v9.txt`, offsets 56, 64 and 72). HEKA's file-format notes give the names and offsets and nothing about
how the three relate to the one C-fast value a person sees at the amplifier.

Version 0.1.0 therefore left `capacitance_fast` out, under the rule that nothing is guessed, and wrote the three
stored values as fields of the `ndx-roundtrip` extension (`capacitance_fast_amplitude_1`, `capacitance_fast_amplitude_2`,
`capacitance_fast_tau`).

Two things were then found.

**What the lab's files hold.** One recording had amplitude 1 at zero, which suggested amplitude 2 alone might be the
C-fast value. A scan of every PatchMaster bundle on one lab computer (2026-12-17) says otherwise:

| | Count |
|---|---|
| Bundles read (duplicates removed), PatchMaster v2x73 (2013) to v2x91 (2021) | 167 |
| With a stored amplifier state | 159 |
| Series read | 3,576 (2,908 voltage clamp, 668 current clamp) |
| Series with amplitude 1 not zero | 3,486 |
| Recordings with amplitude 1 not zero in some series | 151 |

Amplitude 2 ran from 0 to 14.5 pF (median 3.0 pF) and was zero in 60 series. Neither amplitude alone is the setting.

**What HEKA says.** The EPC 10 USB manual (March 2023, section 5.3, "C-Fast Compensation", pages 33 and 34;
`https://www.heka.com/downloads/hardware/manual/m_epc10.pdf`) names the parts:

- "The total C-Fast amplitude (C-Fast Total)", "The filtered C-Fast amplitude (C-Fast Amplitude 2)", "The unfiltered
  C-Fast amplitude (C-Fast Amplitude 1)", each amplitude with its own Tau.
- "If C-Fast Total is changed, then C-Fast Amplitude 1 and C-Fast Amplitude 2 are changed by the same ratio. If
  C-Fast Amplitude 1 and C-Fast Amplitude 2 are changed individually, C-Fast Total is changed as a sum of C-Fast
  Amplitude 1 and C-Fast Amplitude 2."
- "By default, C-Fast Tau 1 is set to 0." Tau runs up to 8 µs.
- The total's range is 0 to 15 pF (0 to 80 pF on a revision N amplifier with the extended range).
- With "Show Compensation Amplitudes" switched off, the amplifier window shows only the total and Tau.

The EPC 9 manual (page 42) says the same of the older amplifier: "the setting consists of two components, a completely
unfiltered one and a second one filtered by τ-fast. The program allows you to set the amplitude of the sum of the two
components and the relative contribution of the filtered component (in %)."

So the number a person sets and reads as C-fast is the sum of the two stored amplitudes.

## Decision

For a PatchMaster voltage-clamp series with a stored amplifier state, `capacitance_fast` is written as
`sCFastAmp1 + sCFastAmp2`, in farads: the amplifier's C-Fast Total.

It is written only when both amplitudes are stored, finite and not negative. A sum of zero is written as zero.

The two amplitudes and the time constant stay as fields of the extension, as stored. The sum is a reading for a person
or a tool that knows only NWB's own fields; the parts are the record.

The series' comments say where the value came from (`nwbFields.capacitance_fast`), citing the manual.

Nothing is written for current clamp: `CurrentClampSeries` has no `capacitance_fast`, and what C-fast does there
(`capacitance_compensation`) is a separate question, not decided here.

## Consequences

- A reader with plain NWB tools gets the C-fast value the experimenter saw, where before the field was absent.
- The value is computed, not stored: it is the one standard amplifier field so far that is a sum of two stored values.
  The round trip does not depend on it, since the state's bytes are in the residual, verbatim.
- The file's single `sCFastTau` is taken to be the filtered component's Tau (Tau 2), since the manual gives Tau 1 a
  default of zero. The manual does not say this of the file; the extension field's name (`capacitance_fast_tau`)
  claims no more than the file does.
- The reading rests on HEKA's EPC 10 USB and EPC 9 manuals. For another amplifier PatchMaster can drive (an Axon or
  an EPC 800, say) the two fields may mean something else; none has been seen. The PatchMaster software manual was
  not read.
- Checked by a test on a made-up state (3 pF + 2 pF gives 5 pF) and by reading the field back with pynwb from one
  real recording's file. Not checked against a C-Fast Total read off an amplifier window for the same recording.
- Files written by 0.1.0 lack the field; converting again with 0.1.1 adds it. The tool's version is in every file.

## Amendments

- 2026-12-19. This record counts 167 bundles; the other documents count 166 not-public recordings. Why they differ was not recorded.
