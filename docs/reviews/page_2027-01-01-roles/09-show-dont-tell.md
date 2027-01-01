GRANT 9 MISMATCH — missing Grep, Glob; holds no forbidden tools (held: Read, Bash, SubagentHandback; Bash covered the searching)

# Role 9: density and figure-first

**Verdict:** nothing blocking. The opening demonstration is the right picture in the right place. The stimulus argument, the page's most contested claim, is the densest passage: three paragraphs' worth of counts, with its one figure drawn at 42% of the available width. The same stimulus limits are then repeated in two more places.

## Count

- **Thresholds.** The 40-words-per-slide rule is for slides. For a scrolling page I used: a section over 120 words, a single block over 60 words, two or more prose-only sections in a row, and a figure under 50% of the section it supports.
- **Measurement.** Words are from text.txt; list markers and table cells are included, so counts are approximate. Figure shares are measured from the 1440 px render, where the content column is 1092 px wide.

| Section | Words | Largest block | Figure | Figure share |
|---|---|---|---|---|
| Opening and demonstration | 108 | 43 | yes, three live panels | about 26% of a 1440×1000 screen; 100% of the column width |
| Why use this (introduction) | 48 | 40 | no | – |
| It reads PatchMaster files | 32 | 27 | no | – |
| Your original file stays | 85 | **77** | no | – |
| It leaves a stimulus out | **192** | **77, twice** | yes | drawing about 461×314 px: **42% of the column width, about 19% of the section** |
| Side by side | **135** | 41 | table | full width |
| Will it work | 98 | 22 | table | full width |
| What it will ask you | 60 | 55 | no | – |
| What is still missing | 90 | 24 | no | – |
| Worth knowing | 88 | 26 | no | – |
| What was checked | **239** | **71** | table | full width |
| Command line | 126 | 32 | code | – |
| Footer | 46 | 30 | no | – |

The last picture ends about 1,425 px down a 3,784 px page. The remaining 60% or so has tables but no figure.

## Findings

**1. Major. The ramp figure is under-sized, and its key counts are buried in prose on both sides of it.**
- **Location:** "It leaves a stimulus out rather than draw it wrong".
- **Evidence:** `.ramp { max-width: 470px }` in site/index.html, line 63. About 630 px to the right of the figure is empty at 1440 px. The reader must hold 83, 45 of 47, 0 of 20, 42 and 5 across a figure break. Those counts are a 2×2 comparison written as sentences.
- **Verified:** yes, from the render and docs/neuroconv-comparison.md.
- **Fix, a reflow plus one small chart.** Above 1100 px, use two columns: the ramp figure on the left at about 55–60% of the width, and a stacked-bar chart on the right replacing the count sentences. On a phone, stack them.

| Stimuli to draw from the protocol | NeuroConv 0.11.0 | nwb-roundtrip |
|---|---|---|
| Steps (47) | 45 right, 2 wrong | 42 right, 5 left out |
| Ramps (20) | 20 wrong | 20 left out |

Use three categories: right, wrong, left out. Label them directly, not by color alone. This shows the argument at a glance, including that NeuroConv draws more steps correctly.

Replacement text above the figures:
> "Unless you recorded the command on its own channel, an ABF file holds only the protocol's settings, and a converter has to draw the stimulus from them. We ran both tools on 83 public ABF files. **Every current and voltage recording came through correctly in both.** The stimulus did not:"

Replacement text below:
> "Where this tool can't draw a stimulus, it writes the protocol's settings instead. [The full comparison, and how to repeat it]"

Keep the recorded-command sentence, but move it to the end of "What is still missing". The PatchMaster sentence is already there.

**2. Major. The chart needs the right unit, which the current sentence gets wrong.**
- **Location:** "We ran NeuroConv 0.11.0 on 83 public ABF files… right for 45 of the 47 that used only steps, and for none of the 20 that used ramps".
- **Evidence:** the comparison document counts 47 and 20 as command **outputs**, in 38 and 19 files. As written, "the 47" reads as 47 of the 83 files.
- **Verified:** yes, against the document; I did not rerun the script.
- **Fix:** title the chart "Stimuli drawn from the protocol (one per command output)". If the prose stays: "right for 45 of 47 step stimuli and none of 20 ramps."
- **Related:** the same document has 6 trains at 0 of 6 for NeuroConv. The page omits them. An optional third row, "Trains (6): 6 wrong / 6 left out", would strengthen the chart at no cost in words.

**3. Major. What happens to the stimulus is told three times and never shown in one place.**
- **Location:** the paragraph after the ramp figure; the two "Stimulus trace" rows in the table; the bullets under "What is still missing".
- **Why it matters:** the owner's users have already stumbled on exactly this point. The reader's question is "what will I get for *my* recording?", which is a lookup, not a list.
- **Verified:** yes for the repetition.
- **Fix:** replace the three bullets with one small table, and let the other places point to it.

| Your recording | Sweeps | Protocol settings | Stimulus trace |
|---|---|---|---|
| ABF, steps | Yes | Yes | Yes |
| ABF, ramps or trains | Yes | Yes | Not yet |
| PatchMaster | Yes | In the stored original | Not yet |

- The solid "Yes" column for sweeps makes the reassurance visible, where the bullets lead with what is absent.
- Keep the closing advice ("describe the protocol in your dataset").
- Two cells need the author's check. "ABF, steps: settings written" is not stated on the page. "ABF, steps: Yes" needs a note that 5 of 47 were left out.

**4. Minor. The PatchMaster check is a 71-word block holding five numbers.**
- **Location:** "What was checked", the bullet starting "**PatchMaster:** it stores the smallest and largest value of each trace…"
- **Verified:** the word count, yes; the 6,748 / 6,707 / 41 / 38 figures, no.
- **Fix:** a figure is wrong here. 41 of 6,748 is a 0.6% sliver, and a bar would visually shrink a caveat that must stay prominent. Restructure as a second results table matching the one above it, headed "Numbers in the NWB file":
  - "ABF, every sample, against pyABF and Neo | 83 of 83 files"
  - "PatchMaster, against the smallest and largest value it stored | 6,707 of 6,748 traces"
- Under the second row, in the style already used for "The other two were published without…": "38 of the 41 others are in one HEKA demonstration file, off by up to 64 mV. We don't yet know which is right."
- Keep this on its own line: "**Before you share PatchMaster recordings, compare a few sweeps with PatchMaster's own display.**" It is an instruction to the reader, currently the last sentence of the densest bullet on the page.
- "No other program's reading has been compared" must stay, here or in the full record. Do not delete it.

**5. Minor. "Your original file stays with the data" is a 77-word block.**
- **Fix:** no new figure. The three-panel demonstration above already is this picture; say so and split the block. Replacement:
> "Any converter can misread a recording, including this one. With the original inside, a mistake can be found and fixed years from now, by someone who has never met you.
>
> You can't simply upload the original alongside: in an ordinary NWB dataset, DANDI's upload program skips `.dat` and `.abf` files. And nobody needs this tool to get it out: each file carries written steps and a short script."

- **Verified:** the word count, yes; the DANDI behavior, no.

**6. Minor. The comparison table gives its width to the wrong column.**
- **Location:** "Side by side".
- **Evidence:** one cell, "Yes, in this page (adding DANDI's subject and cell ID needs the command line)", stretches the nwb-roundtrip column to about 428 px. NWB GUIDE and x-to-nwb get about 112 px each and wrap. That qualification is also printed in green, as if it were part of the advantage.
- **Verified:** yes, from the render.
- **Fix:** shorten the cell to "Yes, in this page", use equal column widths, and add a row "Adds DANDI's subject and cell ID" with "Command line only" for this tool. The other tools' cells must be checked before filling; don't guess them. The caveat is also already under "What it will ask you".

**7. Minor. On a phone the table becomes 36 stacked lines, about 1,120 px, and can no longer be compared across.**
- **Location:** phone render, "Side by side".
- **Verified:** yes, from the render.
- **Fix:** below 700 px keep a real grid of ticks and short words for the yes/no rows, with the tool names as column heads. Put "Latest release" and the longer cells beneath it. The shortened cell in the previous finding makes this possible.

**8. Minor. The figure caption spends its words on provenance, not on the point.**
- **Location:** "A public voltage-clamp recording of a model cell, `model_vc_ramp.abf`. Current: mean of 50 sweeps. The file's ramp is as pyABF, a separate ABF reader, works it out."
- **Evidence:** nothing visible says why the top trace settles the matter. The explanation is only in the SVG title and the comparison document.
- **Verified:** yes.
- **Fix:** "The recorded current slopes, so the cell was sent a ramp, not a step. Model cell in voltage clamp, `model_vc_ramp.abf`, mean of 50 sweeps; ramp as read by pyABF."

## Where prose is right
- **"It reads PatchMaster files":** 27 words, and the first two table rows are its picture.
- **"Use NeuroConv instead if…":** one sentence in a card. It works well.
- **"What it will ask you":** the demonstration shows the actual question once a file is loaded (chosen-asked.png). A screenshot would duplicate it.
- **"Worth knowing when you read the numbers":** three short, separate cautions. If length must come out, this is the best candidate to move to the detailed status page it already links to. Move it, don't delete it.
- **Command block:** code is the right form.

## Checked and found right
- The three demonstration panels fill the whole column, carry little text and prove the main claim before any argument. No reflow needed. Each trace is small (about 285×84 px), but the message is "the same three times", which survives that size.
- On a phone the ramp figure fills the width and its labels stay legible.
- Dark and light versions have the same layout in the parts I compared.
- The counts on the page for steps and ramps (45 of 47, 0 of 20, 42 drawn, 5 left out) match docs/neuroconv-comparison.md.

## Not checked
- Hover, expanded "Details" panels, and widths between 390 and 1440 px: no render was supplied, and only role 10 opens a browser.
- The top of the phone page and the finished converted-file view (chosen.png): I did not view them at readable size.
- The truth of claims beyond those marked verified.

Priority if only some are done: the two-column stimulus reflow with the corrected unit, then the "what will I get" table. Together they remove most of the page's density and lose no caveat.
