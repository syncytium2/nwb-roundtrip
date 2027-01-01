GRANT 9 MISMATCH — missing Grep, Glob; holds no forbidden editing tools (held: Read, Bash, SubagentHandback). I searched with grep in Bash, so no check was lost.

**Verdict:** nothing blocking. The page shows its two main claims as pictures: the round trip in the three panels, and the ramp in the stimulus figure. The density problems are local: one over-annotated table, one overloaded table, and a figure axis missing the number its caption relies on.

## Counts

Thresholds: the 60-word block limit applied as written. The 40-words-per-slide and half-the-canvas limits are slide rules, so I used them only as a guide for a scrolling page. Words are approximate, counted from the HTML. Figure words include the SVG's text and title. Sizes are estimated by eye from the renders.

| Section | Words | Largest block | Figure or table | Share of the 1092 px content column |
|---|---|---|---|---|
| Opening and the three panels (static text only) | 174 | 58 | live figure | 100% wide, about 347 px tall |
| Why use this instead (introduction) | 49 | 41 | none | |
| It reads PatchMaster files | 72 | 64 | none | |
| Your original file stays | 87 | 44 | none (the panels above show it) | |
| It leaves a stimulus out | 398 | 74 | figure and table | figure about 49%, table about 48% |
| When another tool is better | 88 | 54 | none | |
| Side by side | 176 | 50 | table | 100% |
| Will it work | 138 | 47 | table | 100% |
| What you get | 98 | 45 | table | 100% |
| What it will ask you | 60 | 47 | none | |
| What was checked | 272 | 70 | table | 100% |
| Before you share PatchMaster | 121 | 35 | none (bullets) | |
| Command line | 236 | 65 | code block | about 64% |

## Findings

**1. Major · "Will it work on my recordings?", the Yes / Not yet / Untested table · verified: yes (renders, README.md, docs/status.md)**
- Quoted: "PatchMaster files: versions 2x73 (2013) to 2x91 (2021) were tested, and PatchMaster Next 1.0 and 1.5. Clampex ABF 1 and ABF 2 files."
- Issue: a Clampex user's plain yes comes last in a cell full of PatchMaster version numbers. On the phone it is the third and fourth lines. The size limit, which applies to any format, is the last sentence of the PatchMaster Next cell. This is the table that has to stop readers from wrongly ruling themselves out.
- Fix: one subject per row, ABF first. This adds almost no words:
  - **Yes** | Clampex: ABF 1 and ABF 2 files.
  - **Yes** | PatchMaster: versions 2x73 (2013) to 2x91 (2021) were tested, and PatchMaster Next 1.0 and 1.5.
  - **Not yet** | PatchMaster Next 1.6 and later, which save a new format. (keep the rest of that text)
  - **Too big** | Files over about 2 GB, for this page. (README.md lists files that size as "not tried" in general, so don't imply the command line is known to handle them.)
  - **Untested** | unchanged.

**2. Minor · stimulus figure, time axis · verified: yes (SVG coordinates)**
- Quoted: "The current slopes for the whole 50 ms".
- Issue: the axis is labeled only 0 and 120, so the reader can't find the 50 ms the caption argues from.
- Fix: add labels at 50 and 100. In the SVG's own units (46 to 412 for 0 to 120 ms) they go at x = 198.5 and x = 351, y = 280, `text-anchor="middle"`. There is room, because "Time (ms)" sits on the line below.

**3. Minor · the notes under the stimulus score table · verified: yes (docs/neuroconv-comparison.md)**
- Quoted: "Right means it matches pyABF … where NeuroConv drew −80 mV."
- Issue: about 90 words of small gray text in two paragraphs explain a three-row table, and the second paragraph runs over 60 words. On the phone the notes take about as much height as the table. The reader needs only what "right" means and what isn't counted.
- Fix: relocate, don't delete. The linked comparison already holds the hold-last-level setting, the user-list files and the +179 / −80 mV example. Replace the second paragraph with: "Right means it matches pyABF, whose rules for steps this tool follows. Where a Clampex user list set the levels, which pyABF ignores, we used the command the file recorded." Keep the first paragraph.
- No chart is needed here. The small table reads faster than bars would.

**4. Minor · "What it will ask you" · verified: yes (renders)**
- Quoted: "Always: the rig's time zone. For some ABF files: which stimulus went with which channel. … For a few files: the recording date."
- Issue: this is a three-row table typed as a paragraph. The reassurance that most files get one question is hard to see.
- Fix: three bullets in the style used further down the page:
  - **Always:** the rig's time zone.
  - **Some ABF files:** which stimulus went with which channel. Not sure? Leave them unpaired; the recorded sweeps are the same either way.
  - **A few files:** the recording date.

**5. Minor · "Side by side", color · verified: yes (HTML classes and renders)**
- Quoted: "Steps (ABF 2); ramps and trains come out wrong".
- Issue: "wrong" is orange in the score table just above, but plain text here. The table's strongest difference therefore looks the same as "Python" or "No".
- Fix: wrap only "ramps and trains come out wrong" in the existing `flag` class.

**6. Minor · "What was checked", the bullet on the two files that don't match · verified: yes (docs/status.md, docs/validation.md)**
- Quoted: "In one of HEKA's demonstration files … 3 traces differ slightly."
- Issue: a 70-word block. Prose is right here, because two exceptions don't justify a plot, but the explanation of the scale factor belongs in the linked record, which covers this file.
- Fix: "In HEKA's demonstration file `Evoked_APs.dat`, none of the 38 traces match: the current comes out about 33 times too small, because the file's scale factor disagrees with its own stored limits, and the voltage differs by up to 64 mV, which we can't explain. In the other file, 3 traces differ slightly."

**7. Minor · the three panels, trace height · verified: yes (HTML and renders)**
- Issue: each plot is about 90 px tall for 19 overlaid sweeps. These plots are where a visitor first sees their own recording, and the spikes merge. On desktop the second and third panels have empty space at the bottom.
- Fix: in `trace()`, raise the drawing from `H = 110, bottom = 92` to about `H = 150, bottom = 132` on wide screens. Leave the phone as it is, where the three stacked plots already put "Why use this" about 1,680 px down.

## Checked and right

- **Three panels:** they are the correct figure for the round trip, full width, and fully visible without scrolling at 1440 × 1000. The state after a file is loaded is clear, with one question and one button.
- **Stimulus figure and table side by side:** the right layout at 1440 and at 1024 px. The figure isn't squeezed, has no wasted side margins, and its lines are labeled directly. On the phone it goes full width and stays readable. Its caption says what it shows and why it matters, so it needs no cut beyond the axis labels.
- **Half-screen width (1024 px):** all tables fit, with no clipping or sideways scrolling.
- **"Side by side" on the phone:** each row becomes a two-by-two block that repeats the tool names, about 950 px in all. It is long but readable. Four columns would not fit at 390 px, so I don't recommend a change.
- **Prose that should stay prose:** the PatchMaster reason (64 words, just over the limit), the original-file reason, "When another tool is the better choice", and the bullets before sharing. Each is a short argument or advice with nothing to plot.
- **"Recorded sweeps" column (Yes, Yes, Yes):** it carries no contrast, but it gives the reassurance the owner asked for. Keep it.

## Couldn't check

- Exact rendered sizes in a browser, since only role 10 may start one.
- How the panels look with a real recording that has many sweeps or a gap-free trace. The renders I opened show only the simulated file; I did not open chosen.png.
- The light theme at phone and half-screen widths, because those renders are dark only.
