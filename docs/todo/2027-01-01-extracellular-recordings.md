# To do: extracellular recordings

Opened 2027-01-01 at Tony's request, and set aside by Tony the same day. Nothing below is built. Build it on the branch
`confirm-unlabeled` (commit 1e85af7, pushed, not merged), whose code it extends.

## The point to keep hold of

An extracellular electrode can be recorded in voltage clamp (current) or in bridge/current clamp (voltage) (Tony,
2027-01-01). The clamp mode says what the amplifier was doing, not where the electrode was. So the converter must not
infer "extracellular" from the mode, and a field recording written as `CurrentClampSeries` is not mislabeled.

## Where it stands, read from the code

- **PatchMaster and ABF to NWB.** Current in voltage clamp becomes `VoltageClampSeries`; voltage in current clamp becomes
  `CurrentClampSeries` (`src/dat.ts`, `src/abfPlan.ts`). An ABF channel in volts or amperes with neither of those modes
  telegraphed becomes `PatchClampSeries`. The simulated loose-patch fixture round-trips byte for byte.
- **NWB to ABF.** Those types are exported wherever the electrode was. `ElectricalSeries` is refused; this was tried on
  files from DANDI 000233, 000576, 000207 and 000469, which were all refused.
- **Unlabeled series.** On `confirm-unlabeled`, a person is shown the traces and says whether they are current or voltage.
- **DANDI 002134** holds unlabeled series that look like whole-cell recordings, not extracellular ones. Its authors have
  not confirmed that.
- **Not tested:** a real ABF or `.dat` recording known to be extracellular.

## What to do, in order

1. **Ask where the electrode was.** NWB files every patch-clamp series under an `IntracellularElectrode`, so a loose-patch
   or field recording can read as a whole-cell one. Add an optional answer: whole-cell, cell-attached, loose patch, field,
   or unknown. Write it in the electrode's description; with no answer, say it is unknown. PatchMaster's own recording
   mode (which includes on-cell) is already kept and should be shown with the question. Needs a decision record.
2. **Export `ElectricalSeries` with few channels to ABF.** Read each channel's own scale and electrode; write long
   continuous recordings without loading them whole (the exporter is built around sweeps); let the person choose channels
   when there are more than an ABF2 holds (16 analog inputs; check this against the format before relying on it).
   `ElectricalSeries` holds voltage only, so extracellular currents reach NWB as `VoltageClampSeries`, which is exported now.
3. **Run real files:** a public loose-patch or field recording in ABF or `.dat`, and labeled extracellular NWB files from
   several labs, read back with `tools/export_check.py`. Then update the README, `docs/status.md` and `docs/validation.md`.

Proposed as out of scope, for Tony to settle: whole probe recordings as ABF (a Neuropixels probe records 384 channels),
and readers for SpikeGLX, Open Ephys and Intan files, which NeuroConv already converts.
