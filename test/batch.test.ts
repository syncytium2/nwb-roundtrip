import { describe, expect, it } from "vitest";
import { offsetIn, report, resolve, scan, type FileFacts, type Scanned } from "../src/batch.ts";

const facts = (o: Partial<FileFacts> = {}): FileFacts => ({ file: "/d/a.dat", out: "/d/a.nwb", outExists: false, start: "2024-05-09T12:36:31.103", acceptedAsIs: [], ...o });

describe("the offset of a clock time in a zone", () => {
  it("follows daylight saving by the recording's date", () => {
    expect(offsetIn("America/New_York", "2024-01-15T09:00:00")).toEqual({ offset: "-05:00" });
    expect(offsetIn("America/New_York", "2024-07-15T09:00:00.250")).toEqual({ offset: "-04:00" });
    expect(offsetIn("Asia/Kolkata", "2024-07-15T09:00:00")).toEqual({ offset: "+05:30" });
    expect(offsetIn("UTC", "2024-07-15T09:00:00")).toEqual({ offset: "+00:00" });
    // the day clocks change: before and after the change
    expect(offsetIn("America/New_York", "2024-03-10T01:59:59")).toEqual({ offset: "-05:00" });
    expect(offsetIn("America/New_York", "2024-03-10T03:00:00")).toEqual({ offset: "-04:00" });
  });

  it("picks nothing for a clock time that did not happen or happened twice", () => {
    expect(offsetIn("America/New_York", "2024-03-10T02:30:00")).toMatchObject({ why: expect.stringMatching(/did not happen/) });
    expect(offsetIn("America/New_York", "2024-11-03T01:30:00")).toMatchObject({ why: expect.stringMatching(/happened twice.*-04:00 and -05:00|happened twice.*-05:00 and -04:00/) });
    expect(offsetIn("Eastern", "2024-01-15T09:00:00")).toMatchObject({ why: expect.stringMatching(/not a time zone name/) });
  });
});

describe("the scan before a batch", () => {
  it("every file is flagged for its time zone, with the choices, and nothing is chosen for the person", () => {
    const [s] = scan([facts()], {}, undefined, "America/Chicago");
    expect(s.flags.map((g) => g.flag)).toEqual(["no-time-zone"]);
    expect(s.flags[0].fix).toBeNull();
    expect(s.flags[0].options.join("\n")).toMatch(/utcOffset[\s\S]*timeZone[\s\S]*this computer is in America\/Chicago, which gives -05:00[\s\S]*used only if you choose it[\s\S]*skip/);
    expect(resolve(s)).toMatchObject({ unsettled: [expect.stringMatching(/^no-time-zone/)] });
    expect(report([s])).toMatch(/FLAG {4}no-time-zone/);
  });

  it("a choice on the command line holds for every file; a zone gives each file the offset of its own date", () => {
    const two = [facts(), facts({ file: "/d/b.abf", out: "/d/b.nwb", start: "2024-12-09T10:00:00" })];
    expect(scan(two, { utcOffset: "-05:00" }).map(resolve)).toEqual([
      { skip: false, out: "/d/a.nwb", utcOffset: "-05:00", timeZone: undefined, start: undefined },
      { skip: false, out: "/d/b.nwb", utcOffset: "-05:00", timeZone: undefined, start: undefined },
    ]);
    expect(scan(two, { timeZone: "America/Detroit" }).map(resolve)).toMatchObject([
      { utcOffset: "-04:00", timeZone: "America/Detroit" },
      { utcOffset: "-05:00", timeZone: "America/Detroit" },
    ]);
    expect(report(scan(two, { timeZone: "America/Detroit" }))).toMatch(/ready: -> \/d\/a.nwb, times as UTC-04:00 \(America\/Detroit on that date\)/);
  });

  it("a file with no date, one that cannot be converted and one whose output exists each need their own fix", () => {
    const all = [
      facts({ file: "/d/undated.abf", out: "/d/undated.nwb", start: null }),
      facts({ file: "/d/broken.dat", out: "/d/broken.nwb", error: "no tree" }),
      facts({ file: "/d/again.dat", out: "/d/again.nwb", outExists: true }),
    ];
    const first = scan(all, { utcOffset: "-05:00", start: "2001-02-03T04:05:06" });
    // --start is one file's, never a batch's
    expect(first.map((s) => s.flags.filter((g) => g.fix === null).map((g) => g.flag))).toEqual([["no-date"], ["cannot-convert"], ["output-exists"]]);
    expect(first.every((s) => "unsettled" in resolve(s))).toBe(true);

    // the person fills the fixes in; the scan is run again with them
    const filled: Scanned[] = JSON.parse(JSON.stringify(first));
    // the offset chosen on the first command line is not kept: this time a zone is given for every file
    for (const f of filled) for (const g of f.flags) if (g.flag === "no-time-zone") g.fix = null;
    filled[0].flags.find((g) => g.flag === "no-date")!.fix = { start: "2001-02-03T04:05:06" };
    filled[1].flags[0].fix = "skip";
    filled[2].flags.find((g) => g.flag === "output-exists")!.fix = { out: "/d/again-2.nwb" };
    const second = scan(all, { timeZone: "America/New_York" }, filled).map(resolve);
    expect(second).toEqual([
      { skip: false, out: "/d/undated.nwb", utcOffset: "-05:00", timeZone: "America/New_York", start: "2001-02-03T04:05:06" },
      { skip: true, why: "left out by choice (cannot-convert)" },
      { skip: false, out: "/d/again-2.nwb", utcOffset: "-04:00", timeZone: "America/New_York", start: undefined },
    ]);
  });

  it("a fix that does not work is still a flag", () => {
    const bad = (fix: Scanned["flags"][0]["fix"], f = facts()) => {
      const s = scan([f], {})[0];
      s.flags[0].fix = fix;
      return resolve(s);
    };
    expect(bad({ utcOffset: "EST" })).toMatchObject({ unsettled: [expect.stringMatching(/form -05:00/)] });
    expect(bad({ timeZone: "Mars/Olympus" })).toMatchObject({ unsettled: [expect.stringMatching(/not a time zone name/)] });
    expect(bad({ timeZone: "America/New_York" }, facts({ start: "2024-11-03T01:30:00" }))).toMatchObject({ unsettled: [expect.stringMatching(/happened twice/)] });
    expect(bad({})).toMatchObject({ unsettled: [expect.stringMatching(/wants/)] });
    // a file's own fix wins over the command line
    const s = scan([facts()], { utcOffset: "-05:00" }, [{ ...facts(), flags: [{ flag: "no-time-zone", says: "", options: [], fix: { utcOffset: "+01:00" } }] }])[0];
    expect(resolve(s)).toMatchObject({ utcOffset: "+01:00" });
  });

  it("what is accepted as it is, is said and needs no fix", () => {
    const [s] = scan([facts({ acceptedAsIs: ["DAC 0: no command waveform in the NWB file (epoch B is a ramp)"] })], { utcOffset: "-05:00" });
    expect(s.flags.length).toBe(1);
    expect(report([s])).toMatch(/as it is: DAC 0: no command waveform/);
  });
});
