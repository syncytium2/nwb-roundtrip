// The amplifier state PatchMaster stores, decoded.
//
// Layouts, from HEKA's file-format notes (the FileFormat_2x90 set HEKA publishes for PatchMaster "v9" files; the
// importers that cite it give ftp://server.hekahome.de/pub/FileFormat/Patchmasterv9/):
//   AmplTreeFile_v9.txt, headed "PatchMaster v2.74, 02-Dec-2013": AmplifierState (400 bytes), the .amp tree's
//     AmplStateRecord, SeriesRecord and RootRecord, and the enumerations AmplifierType, ADBoardType and Modes.
//   PulsedFile_v9.txt, headed "PatchMaster v2.74, 22-Sep-2014": the pulsed tree's SeriesRecord (SeAmplStateSeries,
//     SeAmplifierState) and TraceRecord.
// No offset here comes from anywhere else. cerebro (commit 1e0b2f23) does not read any of this: its heka.ts says
// "Not yet read: the amplifier (.amp) and solution trees", and its ampSettings.ts reads NWB files, not PatchMaster's.
//
// Where a state is stored (the notes say "the optional amp file, when a multiple amplifier is used"):
//   one amplifier:      in the pulsed tree's series record, SeAmplifierState at 472;
//   several amplifiers: in the .amp tree, root > series > state. The series record there whose SeSeriesCount equals
//                       the pulsed series' SeAmplStateSeries holds one state per amplifier; AmStateCount is the
//                       amplifier's number, the trace's TrAmplIndex.
// The notes give those field names and offsets and not the pairing rule in words. It was checked on one real
// two-amplifier EPC 10 USB recording (PatchMaster v2x90.3): for every series the state so paired has sGSeries equal to
// the trace's TrGSeries to the last bit, sF2Bandwidth equal to TrBandwidth, and 10.24 V / 32768 / sCurrentGain within
// 0.1 percent of TrDataScaler, while the other amplifier's state has none of the three.
//
// Units: the notes name none. PatchMaster stores SI units throughout (TrYUnit says "A" and "V", and the checks above
// hold only if sCurrentGain is in V/A, sGSeries in S and sF2Bandwidth in Hz), so the fields below whose names say
// what they are carry the SI unit in their name. A field whose unit could not be settled that way is in `noUnit`,
// as stored. A one-byte code whose values the notes do not list is in `codes`, as stored, not interpreted.

import { fixedString } from "./bytes.ts";
import { Rec } from "./heka.ts";
import { parseTree } from "./hekaTree.ts";

export const AMPLIFIER_STATE_SIZE = 400;
/** In the pulsed tree's series record (PulsedFile_v9.txt). */
export const Se = { AmplStateSeries: 128, AmplifierState: 472 } as const;
/** In the .amp tree's state record (AmplTreeFile_v9.txt). */
export const Am = { StateCount: 4, AmplifierState: 112, IntSol: 512, ExtSol: 516 } as const;

// AmplTreeFile_v9.txt: "Modes = ( TestMode, VCMode, CCMode, NoMode => (* AmplifierState is invalid *) )"
const MODES = ["TestMode", "VCMode", "CCMode", "NoMode"] as const;
export type AmplifierMode = (typeof MODES)[number];
const AMPLIFIER_TYPES = ["Epc7Ampl", "Epc8Ampl", "Epc9Ampl", "Epc10Ampl", "Epc10PlusAmpl"] as const;
const AD_BOARDS = ["ITC16Board", "ITC18Board", "LIH1600Board"] as const;

// AmplifierState, LONGREAL fields whose unit is settled (see the head of this file). Name, offset.
const SI_FIELDS = {
  currentGain_V_per_A: 8, f2Bandwidth_Hz: 16, f2Frequency_Hz: 24, rsValue_ohm: 32, rsFraction: 40, gLeak_S: 48,
  cFastAmp1_F: 56, cFastAmp2_F: 64, cFastTau_s: 72, cSlow_F: 80, gSeries_S: 88, vHold_V: 112, lastVHold_V: 120,
  vpOffset_V: 128, vLiquidJunction_V: 136, ccIHold_A: 144, ccTrackVHold_V: 160, mConductance_S: 184,
  mCapacitance_F: 192, imon1Bandwidth_Hz: 264, stimFilter_Hz: 296, rsTau_s: 304, vmonFiltBandwidth_Hz: 384,
  vmonFiltFrequency_Hz: 392,
} as const;
// LONGREAL fields given as stored: scale factors and timings whose unit the notes do not give.
const NO_UNIT_FIELDS = {
  sVCStimDacScale: 96, sCCStimScale: 104, sCSlowStimVolts: 152, sTimeoutCSlow: 168, sSearchDelay: 176, sStimScale: 272,
  sDacToAdcDelay: 312, sInputFilterTau: 320, sOutputFilterTau: 328, sVmonFactor: 336, sVmonOffset: 360,
  sCCStimDacScale: 376,
} as const;
// INT16 fields, as stored.
const INT16_FIELDS = {
  sE9Boards: 208, sCSlowCycles: 210, sIMonAdc: 212, sVMonAdc: 214, sMuxAdc: 216, sTestDac: 218, sStimDac: 220,
  sStimDacOffset: 222, sMaxDigitalBit: 224,
} as const;
// BYTE fields, as stored. sAmplKind, sADBoard and sMode are also named below; sSelector is a CHAR. Fillers are not read.
const BYTE_FIELDS = {
  sHasCFastHigh: 226, sCFastHigh: 227, sHasBathSense: 228, sBathSense: 229, sHasF2Bypass: 230, sF2Mode: 231,
  sAmplKind: 232, sIsEpc9N: 233, sADBoard: 234, sBoardVersion: 235, sActiveE9Board: 236, sMode: 237, sRange: 238,
  sF2Response: 239, sRsOn: 240, sCSlowRange: 241, sCCRange: 242, sCCGain: 243, sCSlowToTestDac: 244, sStimPath: 245,
  sCCTrackTau: 246, sWasClipping: 247, sRepetitiveCSlow: 248, sLastCSlowRange: 249, sCanCCFast: 251,
  sCanLowCCRange: 252, sCanHighCCRange: 253, sCanCCTracking: 254, sHasVmonPath: 255, sHasNewCCMode: 256,
  sSelector: 257, sHoldInverted: 258, sAutoCFast: 259, sAutoCSlow: 260, sHasVmonX100: 261, sTestDacOn: 262,
  sQMuxAdcOn: 263, sGain: 280, sFilter1: 281, sStimFilterOn: 282, sRsSlow: 283, sCCCFastOn: 285, sCCFastSpeed: 286,
  sF2Source: 287, sTestRange: 288, sTestDacPath: 289, sMuxChannel: 290, sMuxGain64: 291, sVmonX100: 292,
  sIsQuadro: 293, sF1Mode: 294, sEEPROMKind: 368, sVrefX2: 369, sHasVrefX2AndF2Vmon: 370,
} as const;

export type AmplifierSi = { [K in keyof typeof SI_FIELDS]: number };

export interface AmplifierState extends AmplifierSi {
  /** sStateVersion, e.g. "EPC_v9". */
  stateVersion: string;
  serialNumber: string;
  calibDate: string;
  /** sMode by the notes' Modes; null when the byte is not one of the four listed. "NoMode" means the state is invalid. */
  mode: AmplifierMode | null;
  /** sAmplKind by the notes' AmplifierType; null when the byte is past the five listed (see codes.sAmplKind). */
  amplifierType: string | null;
  /** sADBoard by the notes' ADBoardType; null when the byte is past the three listed. */
  adBoard: string | null;
  /** sRsOn, sStimFilterOn: a byte that is not 0 is on. */
  rsOn: boolean;
  stimFilterOn: boolean;
  noUnit: { [K in keyof typeof NO_UNIT_FIELDS]: number };
  codes: { [K in keyof typeof BYTE_FIELDS | keyof typeof INT16_FIELDS]: number };
}

function mapFields<T extends Record<string, number>>(fields: T, get: (offset: number) => number): { [K in keyof T]: number } {
  const out = {} as { [K in keyof T]: number };
  for (const k of Object.keys(fields) as (keyof T)[]) out[k] = get(fields[k]);
  return out;
}

/**
 * One AmplifierState record. Null when the file does not hold one there: fewer than 400 bytes, or 400 zero bytes
 * (what PatchMaster leaves in the series record when the states are in the .amp tree). A state whose mode is
 * "NoMode" is returned; the notes call it invalid, and stateIsValid() says so.
 */
export function parseAmplifierState(bytes: Uint8Array, littleEndian: boolean): AmplifierState | null {
  if (bytes.byteLength < AMPLIFIER_STATE_SIZE) return null;
  const b = bytes.subarray(0, AMPLIFIER_STATE_SIZE);
  if (b.every((x) => x === 0)) return null;
  const r = new Rec(b, littleEndian);
  const codes = { ...mapFields(BYTE_FIELDS, (o) => r.u8(o)!), ...mapFields(INT16_FIELDS, (o) => r.i16(o)!) };
  return {
    stateVersion: fixedString(b, 0, 8),
    serialNumber: fixedString(b, 200, 8),
    calibDate: fixedString(b, 344, 16),
    mode: MODES[codes.sMode] ?? null,
    amplifierType: AMPLIFIER_TYPES[codes.sAmplKind] ?? null,
    adBoard: AD_BOARDS[codes.sADBoard] ?? null,
    rsOn: codes.sRsOn !== 0,
    stimFilterOn: codes.sStimFilterOn !== 0,
    ...mapFields(SI_FIELDS, (o) => r.f64(o)!),
    noUnit: mapFields(NO_UNIT_FIELDS, (o) => r.f64(o)!),
    codes,
  };
}

/** A state that says which clamp it describes: the notes mark "NoMode" as invalid, and a byte they do not list is not read as a mode. Nor is one whose version text is not text: leftover memory. */
export const stateIsValid = (s: AmplifierState | null): s is AmplifierState => s !== null && s.mode !== null && s.mode !== "NoMode" && /^[ -~]*$/.test(s.stateVersion);

export interface AmpTreeState {
  /** AmStateCount: the amplifier's number. */
  stateCount: number;
  state: AmplifierState | null;
  intSol: number;
  extSol: number;
}

export interface AmpTree {
  /** RoVersionName. */
  versionName: string;
  /** RoAmplifierName, e.g. "EPC10_USB". */
  amplifierName: string;
  series: { /** SeSeriesCount. */ seriesCount: number; states: AmpTreeState[] }[];
}

/** The .amp tree of a bundle (the item's bytes). */
export function parseAmpTree(item: Uint8Array): AmpTree {
  const { root, littleEndian: le } = parseTree(item);
  return {
    versionName: fixedString(root.bytes, 8, 32),
    amplifierName: fixedString(root.bytes, 40, 32),
    series: root.children.map((s) => ({
      seriesCount: new Rec(s.bytes, le).i32(4) ?? 0,
      states: s.children.map((st) => {
        const r = new Rec(st.bytes, le);
        return {
          stateCount: r.i32(Am.StateCount) ?? 0,
          state: parseAmplifierState(st.bytes.subarray(Am.AmplifierState, Am.AmplifierState + AMPLIFIER_STATE_SIZE), le),
          intSol: r.i32(Am.IntSol) ?? 0,
          extSol: r.i32(Am.ExtSol) ?? 0,
        };
      }),
    })),
  };
}

/** What the pulsed tree's trace record says of the amplifier and the cell (PulsedFile_v9.txt); null where the record is too short. */
export interface TraceAmplifier {
  pipetteResistance_ohm: number | null;
  cellPotential_V: number | null;
  sealResistance_ohm: number | null;
  cSlow_F: number | null;
  gSeries_S: number | null;
  rsValue_ohm: number | null;
  gLeak_S: number | null;
  mConductance_S: number | null;
  cm_F: number | null;
  gm_S: number | null;
  gs_S: number | null;
  bandwidth_Hz: number | null;
  /** TrTrHolding: volts in voltage clamp, amperes in current clamp (the notes give no unit; PatchMaster's is SI). */
  holding: number | null;
}

const TrA = {
  Bandwidth: 144, PipetteResistance: 152, CellPotential: 160, SealResistance: 168, CSlow: 176, GSeries: 184,
  RsValue: 192, GLeak: 200, MConductance: 208, CM: 248, GM: 256, GS: 280, TrHolding: 408,
} as const;

export function parseTraceAmplifier(record: Uint8Array, littleEndian: boolean): TraceAmplifier {
  const r = new Rec(record, littleEndian);
  return {
    pipetteResistance_ohm: r.f64(TrA.PipetteResistance), cellPotential_V: r.f64(TrA.CellPotential),
    sealResistance_ohm: r.f64(TrA.SealResistance), cSlow_F: r.f64(TrA.CSlow), gSeries_S: r.f64(TrA.GSeries),
    rsValue_ohm: r.f64(TrA.RsValue), gLeak_S: r.f64(TrA.GLeak), mConductance_S: r.f64(TrA.MConductance),
    cm_F: r.f64(TrA.CM), gm_S: r.f64(TrA.GM), gs_S: r.f64(TrA.GS), bandwidth_Hz: r.f64(TrA.Bandwidth),
    holding: r.f64(TrA.TrHolding),
  };
}

export interface FoundState {
  state: AmplifierState;
  /** Where in the file it was read, in words. */
  source: string;
}

/**
 * The amplifier state for one trace: from the .amp tree when the bundle has one and it holds exactly one state for
 * this series and this amplifier, else the one in the pulsed tree's series record. Null when neither holds a valid
 * state, or the trace is not an amplifier's (TrAmplIndex 0).
 */
export function stateFor(seriesRecord: Uint8Array, littleEndian: boolean, amplIndex: number, ampTree: AmpTree | null): FoundState | null {
  if (amplIndex <= 0) return null;
  if (ampTree) {
    // HEKA's later notes (PulsedFile_v1000.txt) call this field SeAmplStateRef: 0 means the state in the series record,
    // and any other number the .amp tree's, the record's own copy being out of date or leftover memory. Their flag at byte
    // 124 is not followed: in real files it holds what the earlier notes say, the copy's offset, whichever is in use.
    const want = new Rec(seriesRecord, littleEndian).i32(Se.AmplStateSeries);
    const series = ampTree.series.filter((s) => s.seriesCount === want);
    const states = series.length === 1 ? series[0].states.filter((s) => s.stateCount === amplIndex) : [];
    if (states.length === 1 && stateIsValid(states[0].state)) {
      return { state: states[0].state, source: `.amp tree, series ${want}, state ${amplIndex}` };
    }
    if (want !== 0) return null;
  }
  const embedded = parseAmplifierState(seriesRecord.subarray(Se.AmplifierState), littleEndian);
  return stateIsValid(embedded) ? { state: embedded, source: "pulsed tree, series record (SeAmplifierState)" } : null;
}
