# DOE middle school sample questions: import report

## Reviewed corrections

Answer-key fixes from `src/core/importers/doeErrata.ts`, applied after parsing:

- `doe-ms-01-r07-t07` → Y: Corrected: DOE printed the answer as "X) BRAIDED", but braided is choice Y (streams below glaciers form braided patterns). (reviewed 2026-11-08)
- `doe-ms-01-r18-t07` → W: Corrected: DOE printed the answer as "X) LAVA DOMES", but lava domes is choice W. (reviewed 2026-11-08)
- `doe-ms-06-r08-b08` → W: Corrected: DOE printed the answer as "X) 50%", but 50% is choice W (basaltic lava is about 45-52% silica). (reviewed 2026-11-08)
- `doe-ms-08-r17-t17` → X: Corrected: DOE printed the answer as "Y) 2.5", but 2.5 is choice X (one magnitude is a brightness ratio of about 2.512). (reviewed 2026-11-08)
- `doe-ms-16-r02-b17` → X: Corrected: DOE printed the answer as "W) CARBON DIOXIDE", but carbon dioxide is choice X. (reviewed 2026-11-08)

## Answers DOE gets wrong

From `src/core/importers/doeKeys.ts`: 49 answers replaced, 8 marked doubtful and 12 marked out of date, after a check by AI models (the note under each answer says so).

- `doe-ms-01-r06-b16`: DOE ALL → MAPLE TREE; PUMPKIN (ACCEPT: MAPLE; PUMPKIN) (checked 2026-12-24)
- `doe-ms-01-r08-b05`: DOE ALL → RADIO WAVES; X-RAYS; VISIBLE LIGHT (ACCEPT: ALL BUT CATHODE RAYS) (checked 2026-12-24)
- `doe-ms-01-r08-b06`: DOE Z) TEMPERATE, MIDDLE LATITUDE ZONE → Y) SOUTH OF THE ANTARCTIC CIRCLE (checked 2026-12-24)
- `doe-ms-01-r10-b17`: DOE JELLYFISH; CORALS → ALL (ACCEPT: ALL OF THEM, ALL THREE, JELLYFISH; SEA ANEMONES; CORALS) (checked 2026-12-24)
- `doe-ms-02-r04-b02`: DOE TAXIS → TROPISM (checked 2026-12-24)
- `doe-ms-02-r05-b17`: DOE Y) .99 → X) 0.92 (checked 2026-12-24)
- `doe-ms-02-r08-b18`: DOE HYDROELECTRICITY, OIL, NUCLEAR, COAL → OIL; HYDROELECTRICITY; NUCLEAR; COAL (ACCEPT: OIL; HYDROELECTRICITY; COAL; NUCLEAR) (checked 2026-12-24)
- `doe-ms-02-r09-b10`: DOE 12 (Solution: square is 40 feet on a side; 3 posts per side (don't count corners twice)) → 16 (checked 2026-12-24)
- `doe-ms-02-r09-b19`: DOE -10xy – 4x + 6y (ACCEPT: -4x + 6y – 10xy) → -8xy – 4x + 6y (ACCEPT: -8xy + 6y – 4x, -4x + 6y – 8xy, -4x – 8xy + 6y, 6y – 4x – 8xy, 6y – 8xy – 4x) (checked 2026-12-24)
- `doe-ms-02-r10-b24`: DOE TOMATO JUICE, PURE WATER, MILK, HOUSEHOLD LIQUID AMMONIA → TOMATO JUICE; MILK; PURE WATER; HOUSEHOLD LIQUID AMMONIA (ACCEPT: TOMATO JUICE; MILK; WATER; AMMONIA) (checked 2026-12-24)
- `doe-ms-02-r10-b25`: DOE Y) REPEAT THE EXPERIMENT AND AVERAGE IN THE HIGH READING → X) REPEAT THE EXPERIMENT, AND IF NO OTHER READINGS ARE UNUSUALLY HIGH SHE CAN DISCARD THE INITIAL HIGH READING AS LONG AS SHE EXPLAINS WHY (checked 2026-12-24)
- `doe-ms-03-r04-t08`: DOE LOBSTER → NEMATODE; LOBSTER (checked 2026-12-24)
- `doe-ms-03-r06-b03`: DOE W) NORTH → Y) EAST (checked 2026-12-24)
- `doe-ms-03-r06-t11`: DOE Z) 1 DAY → Y) 1 HOUR (checked 2026-12-24)
- `doe-ms-03-r10-b08`: DOE y = -4x + 6 → y = -4x + 9 (checked 2026-12-24)
- `doe-ms-03-r11-t14`: DOE PUPIL → IRIS (checked 2026-12-24)
- `doe-ms-04-r10-b23`: DOE (-3, 1) → (1, -3) (checked 2026-12-24)
- `doe-ms-04-r10-b25`: DOE X) PRESSURE → Z) ENERGY (checked 2026-12-24)
- `doe-ms-04-r12-t05`: DOE ANTARCTIC ICE SHEET → ARCTIC SEA ICE (ACCEPT: ARCTIC, ARCTIC ICE, ARCTIC ICE SHEET, FLOATING SEA ICE) (checked 2026-12-24)
- `doe-ms-04-r16-t02`: DOE IRON → HELIUM (checked 2026-12-24)
- `doe-ms-05-r01-t20`: DOE W) SEA TURTLE → doubtful (checked 2026-12-24)
- `doe-ms-05-r03-b20`: DOE PHOBAETICUS → out of date (checked 2026-12-24)
- `doe-ms-05-r05-t02`: DOE Y) 45°N LATITUDE → doubtful (checked 2026-12-24)
- `doe-ms-05-r06-t14`: DOE Y) WIND → out of date (checked 2026-12-24)
- `doe-ms-05-r08-t09`: DOE Y) MEDIUM SAND → X) COARSE SAND (checked 2026-12-24)
- `doe-ms-05-r13-b15`: DOE KAlSi₂O₂ → KAlSi₃O₈ (checked 2026-12-24)
- `doe-ms-05-r15-b04`: DOE TEXAS → out of date (checked 2026-12-24)
- `doe-ms-05-r16-t02`: DOE Z) ADHERENT JUNCTIONS → Y) TIGHT JUNCTIONS (checked 2026-12-24)
- `doe-ms-05-r16-t08`: DOE POLAR VORTEX (ACCEPT: POLAR CELLS) → HADLEY CELL (ACCEPT: HADLEY CIRCULATION, POLAR CELLS) (checked 2026-12-24)
- `doe-ms-06-r13-t09`: DOE W) X-RAYS → doubtful (checked 2026-12-24)
- `doe-ms-06-r17-b24`: DOE Y) THERE ARE INFINITELY MANY SUCH VALUES OF b → X) THERE IS EXACTLY ONE SUCH VALUE OF b (checked 2026-12-24)
- `doe-ms-06-r17-t08`: DOE W) BARCHAN → X) TRANSVERSE (checked 2026-12-24)
- `doe-ms-07-r06-t01`: DOE Z) ROBERT BOYLE → Y) ROGER BACON (checked 2026-12-24)
- `doe-ms-07-r11-b24`: DOE Y) IN 2009, THE DAM WAS DAMAGED BY A STORM, TEMPORARILY BLACKING OUT THE ENTIRE COUNTRY OF PARAGUAY → out of date (checked 2026-12-24)
- `doe-ms-07-r12-t17`: DOE Y) BOWLINIUM IS LESS DENSE THAN WATER AND AS DENSE AS OIL → W) BOWLINIUM IS LESS DENSE THAN WATER (checked 2026-12-24)
- `doe-ms-08-r04-b20`: DOE X) CRATONS → W) SHIELDS (checked 2026-12-24)
- `doe-ms-08-r08-b05`: DOE X) THE BACTERIUM RHIZOBIUM INFECTING THE ROOTS OF A PEANUT PLANT → doubtful (checked 2026-12-24)
- `doe-ms-08-r10-b14`: DOE SPRING TIDE → NEAP TIDE (ACCEPT: NEAP) (checked 2026-12-24)
- `doe-ms-08-r12-t01`: DOE Z) ALLIGATORS → doubtful (checked 2026-12-24)
- `doe-ms-08-r16-t16`: DOE TIDAL SURGES (ACCEPT: TIDAL SURGE) → doubtful (checked 2026-12-24)
- `doe-ms-08-r17-t21`: DOE X) 3.2 BILLION BASE PAIRS → Y) 3.2 BILLION BASE PAIRS (checked 2026-12-24)
- `doe-ms-09-r01-t20`: DOE 1 HUMAN CELL TO 10 BACTERIAL CELLS (ACCEPT: 1:10) → out of date (checked 2026-12-24)
- `doe-ms-09-r03-b03`: DOE Z) 10% → out of date (checked 2026-12-24)
- `doe-ms-09-r03-t17`: DOE CONTINENTAL DRIFT → PLATE TECTONICS (ACCEPT: THEORY OF PLATE TECTONICS, PLATE TECTONIC THEORY) (checked 2026-12-24)
- `doe-ms-09-r13-t16`: DOE COAL → out of date (checked 2026-12-24)
- `doe-ms-09-r15-b11`: DOE 1, 3, AND 4 → 1; 2; 4 (ACCEPT: VALINE; ISOLEUCINE; PHENYLALANINE) (checked 2026-12-24)
- `doe-ms-10-r02-b01`: DOE HUBBLE → out of date (checked 2026-12-24)
- `doe-ms-10-r05-t15`: DOE 3, 2, 1 (ACCEPT: URANIUM, NATURAL GAS, COAL) → out of date (checked 2026-12-24)
- `doe-ms-10-r09-t04`: DOE X) HYDROPOWER → Y) BIOMASS (checked 2026-12-24)
- `doe-ms-10-r15-t07`: DOE Z) PEAT → Y) ANTHRACITE (checked 2026-12-24)
- `doe-ms-10-r16-t20`: DOE W) SECONDARY ENDOSYMBIOSIS → doubtful (checked 2026-12-24)
- `doe-ms-11-r01-b01`: DOE X) ONE-FOURTH → doubtful (checked 2026-12-24)
- `doe-ms-11-r02-b18`: DOE 2, 3, 4 (ACCEPT: ARKOSE, SHALE, QUARTZ SANDSTONE) → 3 AND 4 (ACCEPT: SHALE AND QUARTZ SANDSTONE) (checked 2026-12-24)
- `doe-ms-11-r02-t11`: DOE W) 4 → out of date (checked 2026-12-24)
- `doe-ms-11-r09-b16`: DOE CANDELA → WATT (ACCEPT: W, JOULE PER SECOND) (checked 2026-12-24)
- `doe-ms-11-r14-t12`: DOE Z) PETROLEUM REFINING → out of date (checked 2026-12-24)
- `doe-ms-11-r17-t12`: DOE Y) 34 → X) 23 (checked 2026-12-24)
- `doe-ms-12-r16-b15`: DOE 2 → 1 AND 2 (checked 2026-12-24)
- `doe-ms-13-r13-b06`: DOE 1 → NONE (ACCEPT: NONE OF THEM, ZERO) (checked 2026-12-24)
- `doe-ms-13-r16-t03`: DOE X) 2 TO 1 → W) 1 TO 1 (checked 2026-12-24)
- `doe-ms-13-r17-b09`: DOE 1, 3, 2 → 3; 1; 2 (ACCEPT: BOROSILICATE GLASS; COPPER; NITROGEN GAS, BOROSILICATE GLASS; COPPER; NITROGEN, GLASS; COPPER; NITROGEN) (checked 2026-12-24)
- `doe-ms-14-r01-t11`: DOE 2 2/3 (ACCEPT: 8/3) → 4 1/6 (ACCEPT: 25/6) (checked 2026-12-24)
- `doe-ms-14-r16-b11`: DOE 10,278 → 10,269 (checked 2026-12-24)
- `doe-ms-16-r06-t17`: DOE (NH₄)SO₄ → (NH₄)₂SO₄ (ACCEPT: H₈N₂O₄S, N₂H₈SO₄) (checked 2026-12-24)
- `doe-ms-16-r08-b16`: DOE 1, 2 → ALL (ACCEPT: ALL OF THEM, ALL THREE, 1; 2; 3, SOLAR FLARE; CORONAL MASS EJECTION; AURORA BOREALIS) (checked 2026-12-24)
- `doe-ms-finals-r01-t13`: DOE Y) x⁶ → X) x¹⁰ (checked 2026-12-24)
- `doe-ms-finals-r02-b02`: DOE COAL, NUCLEAR, HYDROELECTRIC → out of date (checked 2026-12-24)
- `doe-ms-finals-r02-t24`: DOE PULMONARY VEIN → AORTA (checked 2026-12-24)
- `doe-ms-finals-r03-t18`: DOE 1000 → 900 (checked 2026-12-24)

Generated by `npm run data:build:ms` (scripts/doe/build.ts --level ms) from the PDFs listed in `scripts/doe/manifest-ms.json` (source page: https://science.osti.gov/wdts/nsb/Regional-Competitions/Resources/MS-Sample-Questions). Questions: U.S. Department of Energy, public domain; credit and link the DOE Office of Science.

Totals: 250 of 250 round PDFs parsed, 5848 toss-ups, 5848 bonuses, 11690 questions with category, type and answer (99.9%).

"Expected" assumes the packet size of the year: 25 toss-ups/bonuses per round through 2013 (and in the Sample Rounds), 23 for 2014-2020, 15 for the 2021 virtual set and 18 for 2022. "Complete" counts questions that have a mapped category, a printed type and an answer, as a share of the expected number.

## Sets

| Set | Year | Rounds | Toss-ups (parsed/expected) | Bonuses (parsed/expected) | Complete | Flagged questions | Warnings |
|---|---|---|---|---|---|---|---|
| doe-ms-01 | 2009 | 18/18 | 450/450 | 450/450 | 100.0% | 48 | 44 |
| doe-ms-02 | 2008 | 10/10 | 250/250 | 250/250 | 99.2% | 33 | 24 |
| doe-ms-03 | 2007 | 15/15 | 374/375 | 374/375 | 99.7% | 33 | 29 |
| doe-ms-04 | 2010 | 17/17 | 425/425 | 425/425 | 100.0% | 46 | 66 |
| doe-ms-05 | 2011 | 16/16 | 400/400 | 400/400 | 100.0% | 20 | 9 |
| doe-ms-06 | 2012 | 17/17 | 425/425 | 425/425 | 100.0% | 31 | 32 |
| doe-ms-07 | 2013 | 15/15 | 375/375 | 375/375 | 100.0% | 19 | 15 |
| doe-ms-08 | 2014 | 17/17 | 391/391 | 391/391 | 100.0% | 16 | 8 |
| doe-ms-09 | 2015 | 17/17 | 391/391 | 391/391 | 99.9% | 7 | 2 |
| doe-ms-10 | 2016 | 17/17 | 391/391 | 391/391 | 100.0% | 6 | 1 |
| doe-ms-11 | 2017 | 17/17 | 391/391 | 391/391 | 100.0% | 10 | 5 |
| doe-ms-12 | 2018 | 17/17 | 391/391 | 391/391 | 100.0% | 2 | 1 |
| doe-ms-13 | 2019 | 17/17 | 391/391 | 391/391 | 100.0% | 3 | 0 |
| doe-ms-14 | 2020 | 17/17 | 391/391 | 391/391 | 100.0% | 2 | 0 |
| doe-ms-15 | 2021 | 10/10 | 150/150 | 150/150 | 100.0% | 0 | 0 |
| doe-ms-16 | 2022 | 9/9 | 162/162 | 162/162 | 100.0% | 3 | 21 |
| doe-ms-finals | – | 4/4 | 100/100 | 100/100 | 99.5% | 14 | 13 |

### Where the sets come from

DOE's page says the questions were "used at the regional competitions in previous years". The year is the page's (or the file names'); the PDFs' own creation dates and the lines printed on every page are listed as a check.

| Set | Title | Year (evidence) | PDFs created | Running header or footer |
|---|---|---|---|---|
| doe-ms-01 | DOE Middle School Sample Set 1 | 2009 (page text "Sample Questions Set 1 (from 2009)") | 2010-01-06 | "Middle School Round # Page #" |
| doe-ms-02 | DOE Middle School Sample Set 2 | 2008 (page text "Sample Questions Set 2 (from 2008)") | 2004-02-04 | "Junior National Science Bowl Round Robin # Page #"; "Junior National Science Bowl Single Elimination # Page #" |
| doe-ms-03 | DOE Middle School Sample Set 3 | 2007 (page text "Sample Questions Set 3 (from 2007)") | 2011-10-19 | "# Middle School Regional Science Bowl - Round # Page #"; "# Middle School Regional Science Bowl – Round # Page #" |
| doe-ms-04 | DOE Middle School Sample Set 4 | 2010 (page text "Sample Questions Set 4 (from 2010)") | 2012-06-21 | "Round # Page #" |
| doe-ms-05 | DOE Middle School Sample Set 5 | 2011 (page text "Sample Questions Set 5 (from 2011)") | 2012-06-21 | "Round # Page #" |
| doe-ms-06 | DOE Middle School Sample Set 6 | 2012 (page text "Sample Questions Set 6 (from 2012)") | 2015-01-08 | "Round # - Page #"; "Round # Page #" |
| doe-ms-07 | DOE Middle School Sample Set 7 | 2013 (page text "Sample Questions Set 7 (from 2013)") | 2015-12-07 | "Page #"; "DOUBLE ELIMINATION – ROUND # ~ Page #" |
| doe-ms-08 | DOE Middle School Sample Set 8 | 2014 (page text "Sample Questions Set 8 (from 2014)") | 2016-12-14 | "Middle School Round #A Page #" |
| doe-ms-09 | DOE Middle School Sample Set 9 | 2015 (page text "Sample Questions Set 9 (from 2015)") | 2017-11-14 | "Round #A ~ Page #" |
| doe-ms-10 | DOE Middle School Sample Set 10 | 2016 (page text "Sample Questions 10 (from 2016)"; matches file names) | 2019-01-31 | "# National Science Bowl® - Middle School Regional Events Page #" |
| doe-ms-11 | DOE Middle School Sample Set 11 | 2017 (page text "Sample Questions 11 (from 2017)") | 2019-12-17 to 2019-12-18 | "# Middle School Regional NSB® PAGE #"; "Middle School Regional NSB® PAGE #" |
| doe-ms-12 | DOE Middle School Sample Set 12 | 2018 (page text "Sample Questions12* (from 2018)") | 2020-11-09 to 2020-11-10 | "Middle School - Round #A Page #"; "Middle School - Round #A" |
| doe-ms-13 | DOE Middle School Sample Set 13 | 2019 (page text "Sample Questions 13 (from 2019)"; matches file names) | 2021-11-12 | "# Regional Science Bowl – Round #A Page #"; "# Regional Science Bowl – Round # Page #" |
| doe-ms-14 | DOE Middle School Sample Set 14 | 2020 (file names) | 2024-12-05 to 2024-12-10 | "Page #" |
| doe-ms-15 | DOE Middle School Sample Set 15 | 2021 (file names) | 2024-12-10 | – |
| doe-ms-16 | DOE Middle School Sample Set 16 | 2022 (file names) | 2026-02-03 | – |
| doe-ms-finals | DOE Middle School Sample Rounds (round robin and double elimination) | none printed | 2006-10-04 | "Double Elimination #, Page #"; "Round #, Page #" |

## Questions by subject

| Set | biology | chemistry | earth_space | energy | math | physics | general_science | computer_science | physical_science |
|---|---|---|---|---|---|---|---|---|---|
| doe-ms-01 | 180 | 65 | 180 |  | 180 | 93 | 180 |  | 22 |
| doe-ms-02 | 96 | 27 | 106 |  | 102 | 58 | 100 |  | 11 |
| doe-ms-03 | 148 | 69 | 150 |  | 148 | 68 | 150 |  | 15 |
| doe-ms-04 | 138 | 48 | 172 | 100 | 170 | 75 | 134 |  | 13 |
| doe-ms-05 | 148 | 73 | 138 | 96 | 134 | 67 | 128 |  | 16 |
| doe-ms-06 | 170 | 54 | 146 | 102 | 160 | 68 | 136 |  | 14 |
| doe-ms-07 | 150 | 36 | 120 | 90 | 126 | 79 | 144 |  | 5 |
| doe-ms-08 | 136 | 38 | 136 | 102 | 136 | 84 | 136 |  | 14 |
| doe-ms-09 | 136 | 43 | 136 | 102 | 136 | 74 | 136 |  | 19 |
| doe-ms-10 | 136 | 35 | 136 | 102 | 152 | 101 | 102 |  | 18 |
| doe-ms-11 | 170 | 50 | 174 | 102 | 170 | 103 |  |  | 13 |
| doe-ms-12 | 170 | 86 | 170 | 102 | 170 | 74 |  |  | 10 |
| doe-ms-13 | 170 | 74 | 170 | 102 | 170 | 82 |  |  | 14 |
| doe-ms-14 | 170 | 40 | 170 | 102 | 170 | 112 |  |  | 18 |
| doe-ms-15 | 60 | 30 | 60 | 60 | 60 | 26 |  |  | 4 |
| doe-ms-16 | 54 | 54 | 54 | 54 | 54 | 54 |  |  |  |
| doe-ms-finals | 40 | 14 | 40 |  | 40 | 20 | 38 |  | 8 |

Printed categories and where they were mapped:

- LIFE SCIENCE → biology: 1203
- MATH → math: 1155
- GENERAL SCIENCE → general_science: 1145
- Math → math: 1082
- Life Science → biology: 1012
- Earth and Space → earth_space: 900
- Energy → energy: 726
- PHYSICAL SCIENCE → physics: 611
- Physical Science → physics: 572
- ENERGY → energy: 490
- EARTH SCIENCE → earth_space: 476
- PHYSICAL SCIENCE → chemistry: 424
- EARTH AND SPACE → earth_space: 401
- Physical Science → chemistry: 358
- EARTH AND SPACE SCIENCE → earth_space: 311
- General Science → general_science: 238
- Earth & Space → earth_space: 170
- PHYSICAL SCIENCE → physical_science: 118
- Physical Science → physical_science: 96
- Biology → biology: 54
- Chemistry → chemistry: 54
- Physics → physics: 54
- MATHEMATICS → math: 40
- BIOLOGY → biology: 3
- (none) → general_science: 1
- MATH Math → math: 1
- Physical SCIENCE → physics: 1

### Physical Science split

The 2027 rules split middle school Physical Science into Physics and Chemistry. Each question printed as Physical Science goes to the subject the tagger's rules clearly favour (`src/core/importers/doeSubjects.ts`: for each subject, the best topic score plus half the Energy cross-subject score; the winner needs at least 2 and a lead of at least 1); otherwise it keeps the legacy subject `physical_science`. `sourceCategory` keeps the printed category.

Result: 2180 Physical Science questions → 1184 physics (54.3%), 782 chemistry (35.9%), 214 kept as physical_science (9.8%).

| Set | Physics | Chemistry | Kept |
|---|---|---|---|
| doe-ms-01 | 93 | 65 | 22 |
| doe-ms-02 | 58 | 27 | 11 |
| doe-ms-03 | 68 | 69 | 15 |
| doe-ms-04 | 75 | 48 | 13 |
| doe-ms-05 | 67 | 73 | 16 |
| doe-ms-06 | 68 | 54 | 14 |
| doe-ms-07 | 79 | 36 | 5 |
| doe-ms-08 | 84 | 38 | 14 |
| doe-ms-09 | 74 | 43 | 19 |
| doe-ms-10 | 101 | 35 | 18 |
| doe-ms-11 | 103 | 50 | 13 |
| doe-ms-12 | 74 | 86 | 10 |
| doe-ms-13 | 82 | 74 | 14 |
| doe-ms-14 | 112 | 40 | 18 |
| doe-ms-15 | 26 | 30 | 4 |
| doe-ms-finals | 20 | 14 | 8 |

Checked against hand labels in `scripts/doe/split-eval-ms.json`: random printed Physical Science questions (mulberry32 with a partial Fisher-Yates shuffle), each labelled physics, chemistry or "either" (gas laws, heat and phase changes, temperature scales, nuclear fission, measurement) by reading the question without seeing the result.

- **Sample A** (80 questions, seed 20261108) and **sample B** (60, seed 20261109) were used to choose the rule: the topic scores alone put wave questions under chemistry (2 errors on A), topic plus the full cross-subject score put Gibbs energy, chirality and "physical change" under physics (4 errors on B); topic plus half the cross-subject score did best on both.
- **Sample C** (50 questions, seed 20261110) was drawn and labelled after the rule was fixed and scored once: it is the fair estimate.

| Sample | Labelled | "Either" | Clear | Moved | To the labelled subject | Kept as physical_science |
|---|---|---|---|---|---|---|
| A | 80 | 7 | 73 | 71 | 71 (100.0%) | 2 |
| B | 60 | 10 | 50 | 45 | 43 (95.6%) | 5 |
| C | 50 | 7 | 43 | 38 | 37 (97.4%) | 5 |

Moved to the other subject than the label:

- sample B `doe-ms-04-r03-t06`: labelled chemistry, moved to physics (physics 3, chemistry 1.5) — Melting an ice cube and boiling water are examples of what type of change that does not produce a new substanc…
- sample B `doe-ms-05-r16-b16`: labelled chemistry, moved to physics (physics 6.5, chemistry 4) — What is the term describing a type of molecule that lacks an internal plane of symmetry and has a non-superimp…
- sample C `doe-ms-04-r09-b05`: labelled chemistry, moved to physics (physics 5.5, chemistry 4.5) — At a given temperature, the velocity of gases is:

## Topics

Topics, concepts and Energy cross-subjects come from the rule-based tagger in `src/core/tagging.ts` (weighted keyword rules per topic; no network, no AI) and the subject map in `src/core/taxonomy.ts`. A question gets no topic rather than a guess when no rule scores high enough; legacy subjects (1384 General Science and 214 Physical Science questions) get none. Questions per topic are also in `public/data/doe/catalog-ms.json`.

Coverage: 9503 of 10098 core-subject questions have a topic (94.1%).

| Subject | Questions | With a topic | Untagged | Coverage |
|---|---|---|---|---|
| Biology | 2272 | 2197 | 75 | 96.7% |
| Chemistry | 836 | 763 | 73 | 91.3% |
| Earth and Space | 2258 | 2180 | 78 | 96.5% |
| Energy | 1216 | 1099 | 117 | 90.4% |
| Math | 2278 | 2056 | 222 | 90.3% |
| Physics | 1238 | 1208 | 30 | 97.6% |

### Questions per topic

| Subject | Topic | Questions | Share of subject | With concepts |
|---|---|---|---|---|
| Biology | Cells and membranes (`biology.cells-membranes`) | 223 | 9.8% | – |
| Biology | Biochemistry and metabolism (`biology.biochemistry-metabolism`) | 226 | 9.9% | 207 |
| Biology | Molecular biology and biotechnology (`biology.molecular-biotech`) | 132 | 5.8% | – |
| Biology | Genetics (`biology.genetics`) | 143 | 6.3% | – |
| Biology | Evolution and classification (`biology.evolution-classification`) | 84 | 3.7% | – |
| Biology | Ecology (`biology.ecology`) | 138 | 6.1% | – |
| Biology | Animal physiology (`biology.animal-physiology`) | 470 | 20.7% | 465 |
| Biology | Plant biology (`biology.plant-biology`) | 253 | 11.1% | – |
| Biology | Microbiology and immunology (`biology.microbiology-immunology`) | 198 | 8.7% | – |
| Biology | Development (`biology.development`) | 32 | 1.4% | – |
| Biology | Organism diversity (`biology.organism-diversity`) | 298 | 13.1% | 273 |
| Chemistry | Atomic structure (`chemistry.atomic-structure`) | 77 | 9.2% | – |
| Chemistry | Periodic trends (`chemistry.periodic-trends`) | 66 | 7.9% | – |
| Chemistry | Bonding and geometry (`chemistry.bonding-geometry`) | 101 | 12.1% | 92 |
| Chemistry | Stoichiometry and solutions (`chemistry.stoichiometry-solutions`) | 85 | 10.2% | – |
| Chemistry | Gases (`chemistry.gases`) | 44 | 5.3% | – |
| Chemistry | Thermochemistry (`chemistry.thermochemistry`) | 34 | 4.1% | – |
| Chemistry | Kinetics (`chemistry.kinetics`) | 14 | 1.7% | – |
| Chemistry | Equilibrium (`chemistry.equilibrium`) | 7 | 0.8% | – |
| Chemistry | Acids and bases (`chemistry.acids-bases`) | 92 | 11.0% | – |
| Chemistry | Electrochemistry (`chemistry.electrochemistry`) | 41 | 4.9% | – |
| Chemistry | Organic chemistry (`chemistry.organic`) | 84 | 10.0% | 76 |
| Chemistry | Nuclear chemistry (`chemistry.nuclear`) | 6 | 0.7% | – |
| Chemistry | Lab and descriptive chemistry (`chemistry.lab-descriptive`) | 112 | 13.4% | – |
| Earth and Space | Minerals and rocks (`earth_space.minerals-rocks`) | 339 | 15.0% | 334 |
| Earth and Space | Plate tectonics and structure (`earth_space.tectonics-structure`) | 206 | 9.1% | – |
| Earth and Space | Earth's interior (`earth_space.earth-interior`) | 87 | 3.9% | – |
| Earth and Space | Surface processes and hydrology (`earth_space.surface-hydrology`) | 258 | 11.4% | – |
| Earth and Space | Geologic time and fossils (`earth_space.geologic-time-fossils`) | 111 | 4.9% | – |
| Earth and Space | Meteorology and climate (`earth_space.meteorology-climate`) | 329 | 14.6% | 303 |
| Earth and Space | Oceanography (`earth_space.oceanography`) | 212 | 9.4% | – |
| Earth and Space | Solar system (`earth_space.solar-system`) | 323 | 14.3% | 314 |
| Earth and Space | Stars (`earth_space.stars`) | 194 | 8.6% | – |
| Earth and Space | Galaxies and cosmology (`earth_space.galaxies-cosmology`) | 48 | 2.1% | – |
| Earth and Space | Observational astronomy (`earth_space.observational-astronomy`) | 73 | 3.2% | – |
| Energy | Energy conversion and efficiency (`energy.conversion-efficiency`) | 110 | 9.0% | – |
| Energy | Fossil fuels (`energy.fossil-fuels`) | 143 | 11.8% | 133 |
| Energy | Nuclear fission and fusion (`energy.nuclear-energy`) | 104 | 8.6% | – |
| Energy | Solar (`energy.solar`) | 54 | 4.4% | – |
| Energy | Wind, hydro, geothermal and biomass (`energy.renewables`) | 126 | 10.4% | – |
| Energy | Storage, batteries and hydrogen (`energy.storage-hydrogen`) | 79 | 6.5% | – |
| Energy | Grid and transmission (`energy.grid-transmission`) | 40 | 3.3% | – |
| Energy | Energy data and units (`energy.data-units`) | 80 | 6.6% | – |
| Energy | DOE labs, facilities and research programs (`energy.doe-labs`) | 363 | 29.9% | 331 |
| Math | Mental arithmetic (`math.arithmetic`) | 328 | 14.4% | – |
| Math | Algebra (`math.algebra`) | 573 | 25.2% | 516 |
| Math | Plane and solid geometry (`math.geometry`) | 648 | 28.4% | 645 |
| Math | Trigonometry (`math.trigonometry`) | 26 | 1.1% | – |
| Math | Sequences, series and logarithms (`math.sequences-logs`) | 58 | 2.5% | – |
| Math | Vectors, matrices and complex numbers (`math.vectors-matrices-complex`) | 11 | 0.5% | – |
| Math | Calculus (`math.calculus`) | 3 | 0.1% | – |
| Math | Probability and combinatorics (`math.probability-combinatorics`) | 106 | 4.7% | – |
| Math | Statistics (`math.statistics`) | 75 | 3.3% | – |
| Math | Number theory (`math.number-theory`) | 228 | 10.0% | – |
| Physics | Kinematics and forces (`physics.kinematics-forces`) | 246 | 19.9% | 229 |
| Physics | Work, energy and momentum (`physics.work-energy-momentum`) | 128 | 10.3% | – |
| Physics | Rotation and gravitation (`physics.rotation-gravitation`) | 82 | 6.6% | – |
| Physics | Oscillations, waves and sound (`physics.waves-sound`) | 124 | 10.0% | – |
| Physics | Optics (`physics.optics`) | 83 | 6.7% | – |
| Physics | Thermodynamics (`physics.thermodynamics`) | 121 | 9.8% | – |
| Physics | Electrostatics and circuits (`physics.electrostatics-circuits`) | 126 | 10.2% | 122 |
| Physics | Magnetism and induction (`physics.magnetism-induction`) | 43 | 3.5% | – |
| Physics | Fluids (`physics.fluids`) | 73 | 5.9% | – |
| Physics | Relativity and quantum (`physics.relativity-quantum`) | 41 | 3.3% | – |
| Physics | Nuclear and particle physics (`physics.nuclear-particle`) | 141 | 11.4% | – |

### Concepts

Concept lists exist for the most frequent topics of each subject; a question gets up to three concepts of its own topic. Counts are questions per concept (a question can count for several).

- **Biochemistry and metabolism** (207 of 226 questions with a concept): Carbohydrates 58; Lipids 26; Amino acids and protein structure 37; Enzymes and their regulation 37; Glycolysis and fermentation 24; Krebs cycle and oxidative phosphorylation 23; Light reactions of photosynthesis 30; Calvin cycle and carbon fixation 10; ATP and bioenergetics 31; Vitamins and cofactors 12
- **Animal physiology** (465 of 470 questions with a concept): Neurons and the nervous system 95; Hormones and the endocrine system 87; Heart, blood and circulation 117; Lungs and gas exchange 44; Digestion and nutrition 82; Kidneys and osmoregulation 21; Muscles, bones and joints 107; Sense organs 43; Reproductive physiology 12; Homeostasis and thermoregulation 16; Tissues, skin and human disease 54
- **Organism diversity** (273 of 298 questions with a concept): Sponges and cnidarians 23; Flatworms, roundworms and annelids 16; Mollusks 22; Arthropods and insects 66; Echinoderms and invertebrate chordates 19; Fishes 26; Amphibians and reptiles 36; Birds 23; Mammals 33; Fungi and lichens 37; Protists and algae 33; Symmetry, body cavities and body plans 13
- **Bonding and geometry** (92 of 101 questions with a concept): Lewis structures, octets and formal charge 10; VSEPR and molecular geometry 13; Hybridization and sigma and pi bonds 7; Bond and molecular polarity 16; Intermolecular forces 13; Ionic and metallic bonding 35; Molecular orbitals and bond order 7; Crystal structures and solids 6; Coordination compounds 0
- **Organic chemistry** (76 of 84 questions with a concept): Alkanes, alkenes and alkynes 27; Aromatic compounds 1; Functional groups 31; Naming organic compounds 9; Isomers and stereochemistry 5; Substitution and elimination reactions 0; Addition and named reactions 0; Polymers 12; Biomolecules 12; Identification tests and spectra 1
- **Kinematics and forces** (229 of 246 questions with a concept): Motion in one dimension 110; Projectile motion 26; Vectors and relative motion 17; Newton's laws 91; Friction 45; Inclines, pulleys and tension 20; Static equilibrium 9; Elasticity and materials 6
- **Electrostatics and circuits** (122 of 126 questions with a concept): Charge and Coulomb's law 22; Electric fields and Gauss's law 14; Electric potential and potential energy 20; Capacitors and dielectrics 12; Current, resistance and Ohm's law 73; Series and parallel circuits 22; Electric power and energy 27; RC and AC circuits 5; Meters, batteries and circuit components 25
- **Minerals and rocks** (334 of 339 questions with a concept): Mineral identification 124; Silicate minerals 83; Carbonates, oxides and other non-silicates 89; Igneous rocks 106; Sedimentary rocks 101; Metamorphic rocks 43; The rock cycle 7; Crystal systems and structure 20; Ores and gems 21
- **Meteorology and climate** (303 of 329 questions with a concept): Layers and composition of the atmosphere 68; Clouds and precipitation 63; Humidity, lapse rates and stability 31; Air masses and fronts 15; Thunderstorms, tornadoes and hurricanes 54; Winds and global circulation 78; Greenhouse effect and climate change 44; Climate zones and classification 31; El Niño and climate oscillations 9; Weather instruments and forecasting 26; Ice ages and past climates 2
- **Solar system** (314 of 323 questions with a concept): Terrestrial planets 78; Giant planets and rings 78; Moons of the planets 39; Earth's Moon, phases and eclipses 65; Asteroids, comets and meteors 59; Pluto and dwarf planets 7; Orbits and Kepler's laws 61; Formation of the solar system 2; Space missions 31; Seasons and Earth's motions 25; Magnetospheres and aurorae 18
- **Fossil fuels** (133 of 143 questions with a concept): Coal 45; Crude oil and refining 36; Natural gas and methane hydrates 50; Fracking, shale and oil sands 11; Formation, reservoirs and extraction 10; Gasoline, diesel and fuel properties 23; Emissions and pollution control 16; Carbon capture and sequestration 6
- **DOE labs, facilities and research programs** (331 of 363 questions with a concept): Particle and nuclear physics research 72; Materials and condensed matter research 88; Chemistry and catalysis research 113; Biology, genomics and bioenergy research 113; Earth, environment and climate research 24; Astrophysics and cosmology research 16; Fusion and plasma research 15; Supercomputing and quantum computing 31; Light sources, neutron sources and accelerators 66; The national labs and their history 2
- **Algebra** (516 of 573 questions with a concept): Linear equations and systems 64; Lines, slopes and intercepts 134; Quadratics 35; Polynomials and their roots 57; Factoring and simplifying expressions 113; Inequalities and absolute value 42; Functions, composition and inverses 70; Rational functions and asymptotes 7; Exponents and radicals 76; Word problems 13; Graph transformations and symmetry 40
- **Plane and solid geometry** (645 of 648 questions with a concept): Triangles and the Pythagorean theorem 193; Similarity and congruence 36; Circles, arcs and chords 162; Polygons and their angles 224; Area and perimeter 197; Volume and surface area of solids 160; Coordinate geometry 57; Transformations 27; Conic sections 15; Angles and parallel lines 166

### Energy cross-subjects

The discipline an Energy question really tests, set only when the evidence is clear (as at the 2025 Finals: "energy (chemistry)").

| Cross-subject | Questions | Share of Energy |
|---|---|---|
| Biology | 118 | 9.7% |
| Chemistry | 174 | 14.3% |
| Earth and Space | 64 | 5.3% |
| Math | 52 | 4.3% |
| Physics | 345 | 28.4% |
| not set | 463 | 38.1% |

### Evaluation

The hand-labelled samples in `scripts/doe/topic-eval.json` are high school questions (see REPORT.md); the same rules tag the middle school questions, and no separate middle school topic sample has been labelled yet.

## Flags

| Flag | Questions | Meaning |
|---|---|---|
| possible-lost-formatting | 121 | an equation, special symbol or inline image may not have survived text extraction; check the PDF |
| text-corrected | 71 | math symbols lost in text extraction were restored by a reviewed correction (DOE_TEXT_FIXES in src/core/importers/doeErrata.ts) |
| answer-corrected | 49 | DOE's answer is wrong and was replaced (src/core/importers/doeKeys.ts; see the note on the question) |
| number-mismatch | 12 | printed question number out of sequence |
| answer-outdated | 12 | DOE's answer was kept: it was right when printed and is not any more (src/core/importers/doeKeys.ts; see the note on the question) |
| answer-doubtful | 8 | DOE's answer was kept, but no answer is clearly right (src/core/importers/doeKeys.ts; see the note on the question) |
| type-unknown | 6 | Short Answer / Multiple Choice not printed (format guessed) |
| type-mismatch | 6 | printed type contradicts the layout (format follows the layout) |
| erratum | 5 | a reviewed correction from src/core/importers/doeErrata.ts was applied (see the note on the question) |
| image-not-extracted | 2 | the PDF draws an image (often an equation) inside the question |
| mc-answer-mismatch | 1 | the answer text differs from the option it names |
| choices-missing | 1 | multiple choice without all four options |
| choice-letters-fixed | 1 | option letters misprinted in the PDF (read as W, X, Y, Z in order) |
| kind-corrected | 1 | a bonus printed under a TOSS-UP marker (same number as the toss-up before it); read as that bonus |
| choices-reordered | 1 | options printed out of letter order; listed W, X, Y, Z with DOE's letters so the answer key still matches |
| category-unknown | 1 | category missing or not recognised (subject set to general_science) |

## Downloads and failures

No fetch log found.

Every round PDF in the manifest was parsed.

Resources listed on the page but not parsed as rounds: Sample Energy Questions (MS-Sample-Questions_Sample-Set-3_Energy-Category.pdf).

Entries that differ from the page:
- doe-ms-15 Round 7: The page links Set 15 Round 7 to the high school file (HS Set 16 Round 7); the middle school file Set-7-MS-2021.pdf sits next to the other Set 15 rounds and is printed "Middle School / Set 7". (page link: https://science.osti.gov/-/media/wdts/nsb/pdf/HS-Sample-Questions/Sample-Set-16/Set-7-HS-2021.pdf; used: https://science.osti.gov/-/media/wdts/nsb/pdf/MS-Sample-Questions/Sample-Set-15/Set-7-MS-2021.pdf)

## Notes

- **What the sets are.** DOE's page lists Sample Questions Sets 1-16 ("used at the regional competitions in previous years") and a section "Sample Rounds". Most sets print regional headers or footers (see "Where the sets come from"). Set 2's footers name the "Junior National Science Bowl" (round robin and single elimination rounds), and its PDFs were made in February 2004 although the page says "from 2008"; the year is kept as DOE gives it.
- **Sample Rounds (`doe-ms-finals`).** Four tournament rounds, titled as on the page: Round Robin Rounds 2 and 5 and Double Elimination Rounds 1 and 3 (printed "ROUND ROBIN 2", "DOUBLE ELIMINATION ROUND 1", ...), 25 toss-ups and bonuses each, in the 2000s middle school categories (General Science, Earth Science, Mathematics, Life Science, Physical Science). No year or event is printed; the PDFs were made in October 2006. The National Middle School Science Bowl website listed them in 2008 as new round robin and double elimination samples next to "Sample Rounds 1-10" (seen in a search-engine summary of the archived page, which could not be opened from here), so they are most likely rounds of the national middle school event from about 2006. The set has no year and no set number, and its rounds have order 1-4 in page order.
- **Years.** Sets 1-13 take the year from the page's table of contents ("Sample Questions Set 1 (from 2009)", "Sample Questions 10 (from 2016)"), which matches the file names where they carry one (Sets 10 and 13); Sets 14-16 take it from the file names (2020-MS-Rd1.pdf, Set-1-MS-2021.pdf, 2022-MS-1.pdf).
- **Packet sizes.** 25 toss-ups and bonuses per round through 2013 and in the Sample Rounds, 23 for 2014-2020, 15 in the 2021 virtual set (Set 15) and 18 in 2022 (Set 16). Set 3 Round 7 has 24: DOE printed "The toss-up and bonus for Question 8 have been omitted."
- **Subjects.** Life Science → biology, Earth Science and Earth and Space → earth_space, Mathematics → math. Physical Science is split between physics and chemistry where the evidence is clear (see "Physical Science split"). General Science (1,384 questions in Sets 1-10 and the Sample Rounds) stays the legacy subject `general_science`, as in the high school sets: it mixes every subject with units, lab practice and the history of science, so those questions get no topic.
- **Source problems handled** (each is flagged on the question or listed under Warnings): the page links Set 15 Round 7 to the high school file, so the middle school file next to the other Set 15 rounds is used (see the manifest note); numbers printed with an asterisk ("*1)", Set 2; the asterisk is not explained); headers without the parenthesis ("17 LIFE SCIENCE Short Answer", "46 MATH", Sets 2 and 4); "Mutliple Choice"; "ANWER:"; a category printed twice ("MATH Math"); options printed in lower case ("w) light"); a bonus printed under a second TOSS-UP marker (Set 10 Round 14, flag `kind-corrected`); questions 21 and 20 printed in that order (Set 11 Round 14, numbered by position, flag `number-mismatch`); other misprinted numbers (Set 2, `number-mismatch`); a toss-up with neither category nor type (Sample Rounds, Round Robin 5 #16: `category-unknown`, `type-unknown`); an answer printed without its letter (Set 11 Round 1 bonus 13; the letter of the one option it names is used); mixed numbers printed as a whole number and a stacked fraction (3 ½), now read as "3 1/2".
- **Duplicates, kept as DOE publishes them.** Set 16 Round 7 has the same 36 questions as high school Set 17 Round 10 (the two PDFs, made from "2022 MS 7.docx" and "2022 HS 10.docx" on the same day, differ only in one ACCEPT list and the moderator's closing lines); a team using both libraries will meet them twice. Set 2 Round 2 repeats toss-ups and bonuses 7-19 of Set 2 Round 1. Apart from those, 57 question texts appear in more than one middle school round and 24 also appear in the high school library.
- **Known gaps.** As in the high school sets, equations and answers drawn as images (Set 4 Round 11 toss-up 4, Round 17 bonuses 16 and 20; Set 4 Round 4 toss-up 21 lost two of its options) and layouts spread over several lines (stacked exponents, some fractions, matrices) cannot be recovered from text; root signs drawn with lines, and the equation font of Set 8, are read. Such questions carry `possible-lost-formatting` (and `image-not-extracted`, `answer-missing` or `choices-missing` where it applies), until a reviewed correction in `src/core/importers/doeErrata.ts` restores them. Every question with an inline image has been checked against its PDF; in a few the image itself is blank (Set 4 Round 4 toss-up 21 keeps one unknown option, Round 6 toss-up 18 its number).
- **Fetch.** DOE's page answered HTTP 403 to the fetch script (as it did on the last high school run), so the manifest was built from the copy of the page saved on 2026-11-06 by earlier research (`--page-html`) and cross-checked against the link list saved then (251 of 251 links). Of the 251 PDFs, 39 were copied from the research folder and 212 downloaded one at a time, at least 3 s apart, with the importer's User-Agent.

## Spot checks

Questions compared by hand with `pdftotext` output of the PDF. Current parse shown for each.

- **doe-ms-09-r10-t04**: match
  - Life Science / short_answer: What part of the brain is responsible for muscle coordination and is involved with muscle memory?
  - answer: CEREBELLUM
- **doe-ms-14-r15-t15**: match (Physical Science → physics)
  - Physical Science / short_answer: Mark walks 30 meters east and then 40 meters south. In meters, what is the magnitude of his net displacement?
  - answer: 50
- **doe-ms-11-r02-t19**: match; ACCEPT parsed
  - Life Science / short_answer: What type of microscope did van Leeuwenhoek [LOO-wen-hook] use when first observing cells?
  - answer: LIGHT MICROSCOPE; accept: SINGLE-LENS MICROSCOPE
- **doe-ms-11-r02-t21**: match
  - Earth and Space / short_answer: What radiation belts surround the Earth due to charged particles becoming trapped by Earth’s magnetic field?
  - answer: VAN ALLEN BELTS
- **doe-ms-01-r13-t18**: match; stacked fractions read as (15x + 5y)/15 and y/3
  - MATH / short_answer: Simplify the following expression: (15x + 5y)/15
  - answer: x + y/3; accept: x + 1/3 y; flags: possible-lost-formatting
- **doe-ms-06-r11-b07**: match; bracket pronunciation kept
  - LIFE SCIENCE / multiple_choice: Which of the following can prevent cell desiccation [des-i-KAY-shuhn] due to the osmotic pressure?
  - choices: W) An extra cellular membrane · X) Carrier protein · Y) Sodium channel · Z) Hydrogen diffusion pump
  - answer: SODIUM CHANNEL [Y]
- **doe-ms-04-r08-t20**: match (Physical Science → chemistry)
  - PHYSICAL SCIENCE / multiple_choice: Which of the following intermolecular forces is strongest?
  - choices: W) Hydrogen bonding · X) London dispersion force · Y) Dipole-dipole interaction · Z) Hydrophobic interaction
  - answer: HYDROGEN BONDING [W]
- **doe-ms-09-r08-b02**: match
  - Energy / short_answer: In passive solar homes located in the United States, most of the windows face in what cardinal direction?
  - answer: SOUTH
- **doe-ms-11-r06-b17**: match
  - Math / short_answer: If f of x equals –2 times 8 to the x power, what is f of 2/3?
  - answer: –8
- **doe-ms-13-r17-t20**: match
  - Life Science / multiple_choice: Which of the following best describes the earliest fish in the fossil record?
  - choices: W) Jawed with soft bodies · X) Jawed with armored bodies · Y) Jawless with soft bodies · Z) Jawless with armored bodies
  - answer: JAWLESS WITH ARMORED BODIES [Z]
- **doe-ms-13-r15-b23**: match
  - Life Science / short_answer: Identify all of the following three diseases that are caused by protists: 1) African sleeping sickness; 2) Botulism; 3) Zika.
  - answer: 1
- **doe-ms-06-r15-t21**: match
  - LIFE SCIENCE / multiple_choice: As an adaptation to arid environments, Crassulacean [kras-uh-LAY-shuhn] acid metabolizing (CAM) plants open their stomata during the night and close them during…
  - choices: W) Corn · X) Apple · Y) Sugarcane · Z) Pineapple
  - answer: PINEAPPLE [Z]
- **doe-ms-04-r09-t02**: match
  - LIFE SCIENCE / short_answer: Hinge and ball-and-socket are two examples of which kind of body part?
  - answer: JOINT
- **doe-ms-06-r16-t12**: match; tanθ = 3/4 and the answer 5/3 are stacked fractions in the PDF
  - MATH / short_answer: If θ [theta] is an acute angle in a right triangle and tanθ = 3/4 [tangent of theta equals 3 over 4], what is the cscθ [cosecant of theta] as a fraction in lowe…
  - answer: 5/3; flags: possible-lost-formatting
- **doe-ms-02-r01-b15**: match
  - EARTH SCIENCE / multiple_choice: Which of the following is a metamorphic rock:
  - choices: W) sandstone · X) granite · Y) quartz · Z) marble
  - answer: MARBLE [Z]
- **doe-ms-04-r15-b08**: match; "(read as: ...)" pronunciations in the options become [...]
  - EARTH AND SPACE SCIENCE / multiple_choice: Which of the following is an index mineral?
  - choices: W) Chalcopyrite [kahl-koh-PY-ryt] · X) Andalusite [ahn-dah-LUH-syt] · Y) Azurite [AH-zuh-ryt] · Z) Sphene [SFEEN]
  - answer: ANDALUSITE [X]
- **doe-ms-11-r09-b04**: match; x² from the raised 2
  - Math / short_answer: Find the coordinates of all points of intersection of the parabola with equation y = x² + 7x + 10 and the line with equation y = –x – 6.
  - answer: (–4, –2)
- **doe-ms-16-r04-t05**: match (2022 em dash format)
  - Energy / short_answer: Scientists at Brookhaven National Lab are making DNA origami. What two purines are found in DNA origami?
  - answer: GUANINE AND ADENINE; accept: A AND G
- **doe-ms-12-r15-t05**: match; ACCEPT NH₃ and DO NOT ACCEPT in one parenthesis
  - Earth and Space / short_answer: What hydrogen-containing compound comprises the upper-most cloud layers on Jupiter?
  - answer: AMMONIA; accept: NH₃; reject: AMMONIUM
- **doe-ms-14-r17-t19**: match
  - Life Science / short_answer: Hair, horns, and feathers are primarily composed of what structural protein?
  - answer: KERATIN
- **doe-ms-07-r15-t07**: match (General Science kept as a legacy subject)
  - GENERAL SCIENCE / short_answer: What is term for the primary function of the Calvin cycle?
  - answer: CARBON FIXATION
- **doe-ms-05-r09-t08**: match
  - PHYSICAL SCIENCE / multiple_choice: Which of the following is the lowest atomic number above which all elements are synthetic?
  - choices: W) 90 · X) 92 · Y) 95 · Z) 100
  - answer: 92 [X]
- **doe-ms-11-r05-b09**: match
  - Life Science / short_answer: Deoxygenated blood is pumped from the heart to the lungs through which part of the circulatory system?
  - answer: PULMONARY ARTERIES
- **doe-ms-12-r08-b20**: match
  - Physical Science / short_answer: Identify all of the following three actions that can increase the rate of a reaction: 1) Increasing the temperature; 2) Decreasing the concentration of reactant…
  - answer: 1 AND 3
- **doe-ms-15-r01-t15**: match (2021 narrow layout)
  - Math / short_answer: What is the slope of a line perpendicular to the line with equation 9x + 4y = 36?
  - answer: 4/9
- **doe-ms-12-r11-t22**: match
  - Earth and Space / short_answer: What spectral class is classified by the strongest hydrogen Balmer lines?
  - answer: A
- **doe-ms-08-r11-t03**: match
  - PHYSICAL SCIENCE / multiple_choice: What happens to the amount of light reflected as the angle of incidence increases when light passes from air to water?
  - choices: W) It increases · X) It decreases · Y) It remains the same · Z) It increases then decreases
  - answer: IT INCREASES [W]
- **doe-ms-06-r13-t13**: match
  - LIFE SCIENCE / multiple_choice: A plant produces flagellated sperm and the dominant stage in its life cycle is haploid. Which of the following plants best fits this description?
  - choices: W) Fern · X) Moss · Y) Cycad [SY-kad] · Z) Ginkgo
  - answer: MOSS [X]
- **doe-ms-12-r12-t13**: match
  - Earth and Space / multiple_choice: What is the general term for an erosional or non-depositional surface between strata of different ages?
  - choices: W) Unconformity · X) Fault · Y) Cross bedding · Z) Syncline
  - answer: UNCONFORMITY [W]
- **doe-ms-01-r06-t13**: match
  - EARTH SCIENCE / multiple_choice: Which of the following is a volcanic rock that is so lightweight that it can sometimes float on water:
  - choices: W) obsidian · X) pitchstone · Y) pumice · Z) basalt
  - answer: PUMICE [Y]
- **doe-ms-08-r03-t08**: match
  - GENERAL SCIENCE / short_answer: What is the name for the process by which plants absorb light from the Sun and convert it to chemical energy?
  - answer: PHOTOSYNTHESIS
- **doe-ms-16-r06-b09**: match
  - Physics / short_answer: A 1000-kilogram plane is cruising at constant velocity. Its engines are exerting a constant thrust of 90,000 newtons. In meters per second squared, what is the …
  - answer: 0
- **doe-ms-02-r10-t01**: number printed "*1)"; asterisk dropped
  - GENERAL SCIENCE / multiple_choice: Fungi are usually spread most effectively by:
  - choices: W) water born hyphae · X) airborne spores · Y) animal ingestion of spores · Z) soil germination of seeds
  - answer: AIRBORNE SPORES [X]
- **doe-ms-02-r06-b04**: header printed "46 MATH Multiple Choice" (no parenthesis, wrong number): read as bonus 4, number-mismatch
  - MATH / multiple_choice: Assuming a year in a dog’s life is equivalent to 7 years of a human’s life, what is 1 hour of a dog’s life approximately equivalent to in a human’s life?
  - choices: W) 3 ½ hours · X) 7 hours · Y) 5 hours · Z) 4 ½ days
  - answer: 7 HOURS [X]; flags: number-mismatch
- **doe-ms-04-r06-b17**: header printed "17 LIFE SCIENCE Short Answer" (no parenthesis)
  - LIFE SCIENCE / short_answer: There are two main kinds of vaccines. One kind contains an altered virus that produces immunity but does not produce the disease. What is this kind of vaccine c…
  - answer: LIVE; accept: ATTENUATED VIRUS
- **doe-ms-02-r06-b03**: options printed "w) x) y) z)"
  - GENERAL SCIENCE / multiple_choice: The shape of galaxies, stars, planets and their orbits is mostly attributed to:
  - choices: W) light · X) matter · Y) electricity · Z) gravity
  - answer: GRAVITY [Z]
- **doe-ms-02-r10-b09**: first option printed "w) plasma cells"
  - LIFE SCIENCE / multiple_choice: Which of the following cells would typically be capable of the greatest amount of phagocytosis
  - choices: W) plasma cells · X) lymphocytes · Y) mast cells · Z) macrophages
  - answer: MACROPHAGES [Z]
- **doe-ms-10-r14-b16**: bonus printed under a TOSS-UP marker: kind-corrected; the round keeps 23 pairs and its numbering
  - Physical Science / multiple_choice: A discharged capacitor is connected to a DC battery. One-half second after the connection is made, an ammeter in line with the capacitor shows that the current …
  - choices: W) The current will remain constant at 1.2 amps · X) The current will stay constant at 1.2 amps and then rapidly drop to zero · Y) The current will slowly increase to a maximum and then slowly decrease to zero · Z) The current will steadily decrease to zero
  - answer: THE CURRENT WILL STEADILY DECREASE TO ZERO [Z]; flags: kind-corrected
- **doe-ms-11-r14-t20**: printed "21)" before "20)": numbered by position, number-mismatch
  - Physical Science / multiple_choice: Which of the following nitrogen-containing functional groups also contains oxygen?
  - choices: W) Amide [AM-ide] · X) Amine [ah-MEEN] · Y) Imine [IH-meen] · Z) Nitrile [NYE-trial]
  - answer: AMIDE [W]; flags: number-mismatch
- **doe-ms-09-r09-t10**: answer line printed "ANWER: X) OAK TREE"
  - Life Science / multiple_choice: Which of the following is a vascular plant?
  - choices: W) Spanish moss · X) Oak tree · Y) Green algae · Z) Fern lichen
  - answer: OAK TREE [X]
- **doe-ms-02-r10-t16**: mixed numbers printed as whole number + stacked fraction: 3 1/2 + 2 1/3 + 1 1/12, answer 6 11/12
  - MATH / short_answer: Add the following: 3 1/2 + 2 1/3 + 1 1/12 =
  - answer: 6 11/12; flags: possible-lost-formatting
- **doe-ms-finals-r02-t16**: toss-up printed with neither category nor type: category-unknown, type-unknown
  -  / short_answer: What is the most common term given to the collection of 12 constellations that the Sun appears to pass in front of during a full Earth year?
  - answer: ZODIAC; flags: category-unknown, type-unknown
- **doe-ms-11-r01-b13**: answer printed "IT INCREASES" without a letter: W, the one option it names
  - Energy / multiple_choice: As a spring is compressed, which of the following best describes what happens to the amount of elastic potential energy stored in the spring?
  - choices: W) It increases · X) It decreases · Y) It is unchanged · Z) It decreases, then increases
  - answer: IT INCREASES [W]
- **doe-ms-07-r07-b17**: type printed "Mutliple Choice"
  - LIFE SCIENCE / multiple_choice: Among adult humans, there is a wide range of individual heights. When the heights of members in a population are plotted, a bell shaped curve is formed. Which o…
  - choices: W) Complete dominance · X) Incomplete dominance · Y) Co-dominance · Z) Polygenic inheritance
  - answer: POLYGENIC INHERITANCE [Z]
- **doe-ms-08-r17-t18**: category printed "MATH Math"
  - MATH Math / short_answer: Find the product of 111 and 89.
  - answer: 9879
- **doe-ms-08-r17-t17**: erratum: DOE printed "Y) 2.5"; 2.5 is X
  - EARTH AND SPACE / multiple_choice: Rounding your answer to the nearest tenth, a difference of one in the apparent magnitudes of two stars means that the brighter star appears how many times as br…
  - choices: W) 2.0 · X) 2.5 · Y) 3.2 · Z) 10.0
  - answer: 2.5 [X]; flags: erratum
- **doe-ms-15-r07-t01**: from the middle school file Set-7-MS-2021.pdf, not the high school file the page links to
  - Life Science / short_answer: Microtubules, microfilaments, and intermediate filaments together form what network of support structures for the cell?
  - answer: CYTOSKELETON
- **doe-ms-03-r07-t09**: Round 7 skips question 8 as printed ("omitted"); toss-up 9 keeps its number
  - GENERAL SCIENCE / multiple_choice: Which of the following produces red-colored eyes in humans in some photographs taken with a flash:
  - choices: W) light that reflects off the retina · X) light of a certain wavelength that is scattered by the cornea · Y) light that is illuminating the optic nerve · Z) certain films react with red light more than others
  - answer: LIGHT THAT REFLECTS OFF THE RETINA [W]

## Rounds

### doe-ms-01 (2009)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-1_m_round01.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 2 | ROUND 2 | Sample-Set-1_m_round02.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND 3 | Sample-Set-1_m_round03.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 4 | ROUND 4 | Sample-Set-1_m_round04.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 5 | ROUND 5 | Sample-Set-1_m_round05.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 6 | ROUND 6 | Sample-Set-1_m_round06.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 7 | ROUND 7 | Sample-Set-1_m_round07.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 8 | ROUND 8 | Sample-Set-1_m_round08.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-1_m_round09.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 10 | ROUND 10 | Sample-Set-1_m_round10.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 11 | ROUND 11 | Sample-Set-1_m_round11.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 12 | ROUND 12 | Sample-Set-1_m_round12.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 13 | ROUND 13 | Sample-Set-1_m_round13.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 14 | ROUND 14 | Sample-Set-1_m_round14.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 15 | ROUND 15 | Sample-Set-1_m_round15.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 16 | ROUND 16 | Sample-Set-1_m_round16.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 17 | ROUND 17 | Sample-Set-1_m_round17.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 18 | ROUND 18 | Sample-Set-1_m_round18.pdf | 13 | 25/25 | 25/25 | 4 |  |

### doe-ms-02 (2008)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND ROBIN 1 | Sample-Set-2_sample_questions_r1.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 2 | ROUND ROBIN 2 | Sample-Set-2_sample_questions_r2.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 3 | ROUND ROBIN 3 | Sample-Set-2_sample_questions_r3.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND ROBIN 4 | Sample-Set-2_sample_questions_r4.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 5 | ROUND ROBIN 5 | Sample-Set-2_sample_questions_r5.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 6 | ROUND ROBIN 6 | Sample-Set-2_sample_questions_r6.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Round 7 | ROUND ROBIN 7 | Sample-Set-2_sample_questions_r7.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 8 | SINGLE ELIMINATION ROUND 1 | Sample-Set-2_sample_questions_r8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | SINGLE ELIMINATION ROUND 2 | Sample-Set-2_sample_questions_r9.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 10 | SINGLE ELIMINATION ROUND 3 | Sample-Set-2_sample_questions_r10.pdf | 13 | 25/25 | 25/25 | 5 |  |

### doe-ms-03 (2007)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-3_Round-1C-MS.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 2 | ROUND 2 | Sample-Set-3_Round-2C-MS.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND 3 | Sample-Set-3_Round-3C-MS.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND 4 | Sample-Set-3_Round-4C-MS.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 5 | ROUND 5 | Sample-Set-3_Round-5C-MS.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 6 | ROUND 6 | Sample-Set-3_Round-6C-MS.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 7 | ROUND 7 | Sample-Set-3_Round-7C-MS.pdf | 13 | 24/25 | 24/25 | 1 | **expected 25**; 1 stray line(s) |
| Round 8 | ROUND 9 | Sample-Set-3_Round-8C-MS.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 11 | Sample-Set-3_Round-9C-MS.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 10 | ROUND 12 | Sample-Set-3_Round-10C-MS.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 11 | ROUND 13 | Sample-Set-3_Round-11C-MS.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 12 | ROUND 14 | Sample-Set-3_Round-12C-MS.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 13 | ROUND 15 | Sample-Set-3_Round-13C-MS.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 14 | ROUND 16 | Sample-Set-3_Round-14C-MS.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 15 | ROUND 17 | Sample-Set-3_Round-15C-MS.pdf | 13 | 25/25 | 25/25 | 1 |  |

### doe-ms-04 (2010)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-4_Round1.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 2 | ROUND 2 | Sample-Set-4_Round2.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND 3 | Sample-Set-4_Round3.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 4 | ROUND 4 | Sample-Set-4_Round4.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 5 | ROUND 5 | Sample-Set-4_Round5.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 6 | ROUND 6 | Sample-Set-4_Round6.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 7 | ROUND 7 | Sample-Set-4_Round7.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 8 | ROUND 8 | Sample-Set-4_Round8.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 9 | ROUND 9 | Sample-Set-4_Round9.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 10 | ROUND 10 | Sample-Set-4_Round10.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 11 | ROUND 11 | Sample-Set-4_Round11.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 12 | ROUND 12 | Sample-Set-4_Round12.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 13 | ROUND 13 | Sample-Set-4_Round13.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 14 | ROUND 14 | Sample-Set-4_Round14.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 15 | ROUND 15 | Sample-Set-4_Round15.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 16 | ROUND 16 | Sample-Set-4_Round16.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 17 | ROUND 17 | Sample-Set-4_Round17.pdf | 13 | 25/25 | 25/25 | 4 |  |

### doe-ms-05 (2011)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-5_Round1.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 2 | ROUND 2 | Sample-Set-5_Round2.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 3 | ROUND 3 | Sample-Set-5_Round3.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND 4 | Sample-Set-5_Round4.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 5 | ROUND 5 | Sample-Set-5_Round5.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 6 | ROUND 6 | Sample-Set-5_Round6.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 7 | ROUND 7 | Sample-Set-5_Round7.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 8 | ROUND 8 | Sample-Set-5_Round8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-5_Round9.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 10 | ROUND 10 | Sample-Set-5_Round10.pdf | 14 | 25/25 | 25/25 | 0 |  |
| Round 11 | ROUND 11 | Sample-Set-5_Round11.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 12 | ROUND 12 | Sample-Set-5_Round12.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 13 | ROUND 13 | Sample-Set-5_Round13.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 14 | ROUND 14 | Sample-Set-5_Round14.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 15 | ROUND 15 | Sample-Set-5_Round15.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 16 | ROUND 16 | Sample-Set-5_Round16.pdf | 13 | 25/25 | 25/25 | 4 |  |

### doe-ms-06 (2012)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-6_Round1.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 2 | ROUND 2 | Sample-Set-6_Round2.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 3 | ROUND 3 | Sample-Set-6_Round3.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND 4 | Sample-Set-6_Round4.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 5 | ROUND 5 | Sample-Set-6_Round5.pdf | 13 | 25/25 | 25/25 | 4 | 1 stray line(s) |
| Round 6 | ROUND 6 | Sample-Set-6_Round6.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 7 | ROUND 7 | Sample-Set-6_Round7.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 8 | ROUND 8 | Sample-Set-6_Round8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-6_Round9.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 10 | ROUND 10 | Sample-Set-6_Round10.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 11 | ROUND 11 | Sample-Set-6_Round11.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 12 | ROUND 12 | Sample-Set-6_Round12.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 13 | ROUND 13 | Sample-Set-6_Round13.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 14 | ROUND 14 | Sample-Set-6_Round14.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 15 | ROUND 15 | Sample-Set-6_Round15.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 16 | ROUND 16 | Sample-Set-6_Round16.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 17 | ROUND 17 | Sample-Set-6_Round17.pdf | 13 | 25/25 | 25/25 | 2 |  |

### doe-ms-07 (2013)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-7_MS_Round-1.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 2 | ROUND 2 | Sample-Set-7_MS_Round-2.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 3 | ROUND 3 | Sample-Set-7_MS_Round-3.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND 4 | Sample-Set-7_MS_Round-4.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 5 | ROUND 5 | Sample-Set-7_MS_Round-5.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 6 | ROUND 6 | Sample-Set-7_MS_Round-6.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 7 | ROUND 7 | Sample-Set-7_MS_Round-7.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 8 | ROUND 8 | Sample-Set-7_MS_Round-8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-7_MS_Round-9.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 10 | ROUND 10 | Sample-Set-7_MS_Round-10.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 11 | DOUBLE ELIMINATION – ROUND 3 | Sample-Set-7_MS_Round-11.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 12 | ROUND 12 | Sample-Set-7_MS_Round-12.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 13 | ROUND 13 | Sample-Set-7_MS_Round-13.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 14 | ROUND 14 | Sample-Set-7_MS_Round-14.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 15 | ROUND 15 | Sample-Set-7_MS_Round-15.pdf | 13 | 25/25 | 25/25 | 1 |  |

### doe-ms-08 (2014)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 A | Sample-Set-8_Round-1-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND 2A | Sample-Set-8_Round-2-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND 3A | Sample-Set-8_Round-3-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 4 | ROUND 4 A | Sample-Set-8_Round-4-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 5 | ROUND 5A | Sample-Set-8_Round-5-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-Set-8_Round-6-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 7 | ROUND 7A | Sample-Set-8_Round-7-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-8_Round-8-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 9 | ROUND 9A | Sample-Set-8_Round-9-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 10 | ROUND 10A | Sample-Set-8_Round-10-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 11 | ROUND 11A | Sample-Set-8_Round-11-A.pdf | 12 | 23/23 | 23/23 | 2 | 1 stray line(s) |
| Round 12 | ROUND 12A | Sample-Set-8_Round-12-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 13 | ROUND 13A | Sample-Set-8_Round-13-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | ROUND 14A | Sample-Set-8_Round-14-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND 15A | Sample-Set-8_Round-15-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 16 | ROUND 16A | Sample-Set-8_Round-16-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | ROUND 17A | Sample-Set-8_Round-17-A.pdf | 12 | 23/23 | 23/23 | 3 |  |

### doe-ms-09 (2015)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1A | Sample-Set-9_RegionalMS_1.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 2 | ROUND 2A | Sample-Set-9_RegionalMS_2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND 3A | Sample-Set-9_RegionalMS_3A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 4 | ROUND 4A | Sample-Set-9_RegionalMS_4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-Set-9_RegionalMS_5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-Set-9_RegionalMS_6A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND 7A | Sample-Set-9_RegionalMS_7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-9_RegionalMS_8A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 9 | ROUND 9A | Sample-Set-9_RegionalMS_9A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND 10A | Sample-Set-9_RegionalMS_10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-Set-9_RegionalMS_11A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 12 | ROUND 12A | Sample-Set-9_RegionalMS_12A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND 13A | Sample-Set-9_RegionalMS_13A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | ROUND 14A | Sample-Set-9_RegionalMS_14A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND 15A | Sample-Set-9_RegionalMS_15A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 16 | ROUND 16A | Sample-Set-9_RegionalMS_16A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | ROUND 17A | Sample-Set-9_RegionalMS_17A.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-ms-10 (2016)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-10_1A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND 2 | Sample-Set-10_2A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 3 | ROUND 3A | Sample-Set-10_3A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-Set-10_4A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-Set-10_5A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 6 | ROUND 6A | Sample-Set-10_6A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND 7A | Sample-Set-10_7A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-10_8A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND 9A | Sample-Set-10_9A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 10 | ROUND 10A | Sample-Set-10_10A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-Set-10_11A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | ROUND 12A | Sample-Set-10_12A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND 13A | Sample-Set-10_13A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | ROUND 14A | Sample-Set-10_14A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 15 | ROUND 15A | Sample-Set-10_15A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 16 | ROUND 16A | Sample-Set-10_16A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | ROUND 17A | Sample-Set-10_17A_MS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-ms-11 (2017)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-set-11_MS_1.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 2 | ROUND 2 | Sample-set-11_MS_2.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 3 | ROUND 3A | Sample-set-11_MS_3A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-set-11_MS_4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-set-11_MS_5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-set-11_MS_6A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND 7A | Sample-set-11_MS_7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-set-11_MS_8A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND 9A | Sample-set-11_MS_9A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 10 | ROUND 10A | Sample-set-11_MS_10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-set-11_MS_11A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | ROUND 12A | Sample-set-11_MS_12A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND 13A | Sample-set-11_MS_13A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | ROUND 14A | Sample-set-11_MS_14A.pdf | 12 | 23/23 | 23/23 | 5 |  |
| Round 15 | ROUND 15A | Sample-set-11_MS_15A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | ROUND 16A | Sample-set-11_MS_16A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | ROUND 17A | Sample-set-11_MS_17A.pdf | 12 | 23/23 | 23/23 | 1 |  |

### doe-ms-12 (2018)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | MIDDLE SCHOOL - ROUND 1A | Sample-Set-12_MSRound-1.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | MIDDLE SCHOOL - ROUND 2A | Sample-Set-12_MSRound-2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | MIDDLE SCHOOL - ROUND 3A | Sample-Set-12_MSRound-3.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | MIDDLE SCHOOL - ROUND 4A | Sample-Set-12_MSRound-4.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | MIDDLE SCHOOL - ROUND 5A | Sample-Set-12_MSRound-5.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | MIDDLE SCHOOL - ROUND 6A | Sample-Set-12_MSRound-6.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 7 | MIDDLE SCHOOL - ROUND 7A | Sample-Set-12_MSRound-7.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | MIDDLE SCHOOL - ROUND 8A | Sample-Set-12_MSRound-8.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | MIDDLE SCHOOL - ROUND 9A | Sample-Set-12_MSRound-9.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | MIDDLE SCHOOL - ROUND 10A | Sample-Set-12_MSRound-10.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | MIDDLE SCHOOL - ROUND 11A | Sample-Set-12_MSRound-11.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | MIDDLE SCHOOL - ROUND 12A | Sample-Set-12_MSRound-12.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | MIDDLE SCHOOL - ROUND 13A | Sample-Set-12_MSRound-13.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | MIDDLE SCHOOL - ROUND 14A | Sample-Set-12_MSRound-14.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | MIDDLE SCHOOL - ROUND 15A | Sample-Set-12_MSRound-15.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | MIDDLE SCHOOL - ROUND 16A | Sample-Set-12_MSRound-16.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | MIDDLE SCHOOL - ROUND 17A | Sample-Set-12_MSRound-17.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-ms-13 (2019)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | MIDDLE SCHOOL - ROUND 1 | Sample-Set-13_2019-NSB-MSR-Round-1A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | MIDDLE SCHOOL - ROUND 2 | Sample-Set-13_2019-NSB-MSR-Round-2A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | MIDDLE SCHOOL - ROUND 3A | Sample-Set-13_2019-NSB-MSR-Round-3A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | MIDDLE SCHOOL - ROUND 4A | Sample-Set-13_2019-NSB-MSR-Round-4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | MIDDLE SCHOOL - ROUND 5A | Sample-Set-13_2019-NSB-MSR-Round-5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | MIDDLE SCHOOL - ROUND 6A | Sample-Set-13_2019-NSB-MSR-Round-6A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | MIDDLE SCHOOL - ROUND 7A | Sample-Set-13_2019-NSB-MSR-Round-7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | MIDDLE SCHOOL - ROUND 8A | Sample-Set-13_2019-NSB-MSR-Round-8A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | MIDDLE SCHOOL - ROUND 9A | Sample-Set-13_2019-NSB-MSR-Round-9A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | MIDDLE SCHOOL - ROUND 10A | Sample-Set-13_2019-NSB-MSR-Round-10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | MIDDLE SCHOOL - ROUND 11A | Sample-Set-13_2019-NSB-MSR-Round-11A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | MIDDLE SCHOOL - ROUND 12A | Sample-Set-13_2019-NSB-MSR-Round-12A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | MIDDLE SCHOOL - ROUND 13A | Sample-Set-13_2019-NSB-MSR-Round-13A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | MIDDLE SCHOOL - ROUND 14A | Sample-Set-13_2019-NSB-MSR-Round-14A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | MIDDLE SCHOOL - ROUND 15A | Sample-Set-13_2019-NSB-MSR-Round-15A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | MIDDLE SCHOOL - ROUND 16A | Sample-Set-13_2019-NSB-MSR-Round-16A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | MIDDLE SCHOOL - ROUND 17A | Sample-Set-13_2019-NSB-MSR-Round-17A.pdf | 12 | 23/23 | 23/23 | 1 |  |

### doe-ms-14 (2020)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND ROBIN – ROUND 1 | Sample-Set-14_2020-MS-Rd1.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 2 | ROUND ROBIN – ROUND 2 | Sample-Set-14_2020-MS-Rd2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND ROBIN – ROUND 3 | Sample-Set-14_2020-MS-Rd3.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND ROBIN – ROUND 4 | Sample-Set-14_2020-MS-Rd4.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND ROBIN – ROUND 5 | Sample-Set-14_2020-MS-Rd5.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND ROBIN – ROUND 6 | Sample-Set-14_2020-MS-Rd6.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND ROBIN – ROUND 7 | Sample-Set-14_2020-MS-Rd7.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND ROBIN – ROUND 8 | Sample-Set-14_2020-MS-Rd8.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND ROBIN – ROUND 9 | Sample-Set-14_2020-MS-Rd9.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND ROBIN – ROUND 10 | Sample-Set-14_2020-MS-Rd10.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND ROBIN – ROUND 11 | Sample-Set-14_2020-MS-Rd11.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | ROUND ROBIN – ROUND 12 | Sample-Set-14_2020-MS-Rd12.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND ROBIN – ROUND 13 | Sample-Set-14_2020-MS-Rd13.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | ROUND ROBIN – ROUND 14 | Sample-Set-14_2020-MS-Rd14.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND ROBIN – ROUND 15 | Sample-Set-14_2020-MS-Rd15.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | ROUND ROBIN – ROUND 16 | Sample-Set-14_2020-MS-Rd16.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | ROUND ROBIN – ROUND 17 | Sample-Set-14_2020-MS-Rd17.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-ms-15 (2021)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | Set 1 | Sample-Set-15_Set-1-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 2 | Set 2 | Sample-Set-15_Set-2-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 3 | Set 3 | Sample-Set-15_Set-3-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 4 | Set 4 | Sample-Set-15_Set-4-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 5 | Set 5 | Sample-Set-15_Set-5-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 6 | Set 6 | Sample-Set-15_Set-6-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 7 | Set 7 | Sample-Set-15_Set-7-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 8 | Set 8 | Sample-Set-15_Set-8-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 9 | Set 9 | Sample-Set-15_Set-9-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |
| Round 10 | Set 10 | Sample-Set-15_Set-10-MS-2021.pdf | 15 | 15/15 | 15/15 | 0 |  |

### doe-ms-16 (2022)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 |  | Sample-Set-16_2022-MS-1.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 2 |  | Sample-Set-16_2022-MS-2.pdf | 18 | 18/18 | 18/18 | 1 | 5 stray line(s) |
| Round 3 |  | Sample-Set-16_2022-MS-3.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 4 |  | Sample-Set-16_2022-MS-4.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 5 |  | Sample-Set-16_2022-MS-5.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 6 |  | Sample-Set-16_2022-MS-6.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 7 |  | Sample-Set-16_2022-MS-7.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 8 |  | Sample-Set-16_2022-MS-8.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 9 |  | Sample-Set-16_2022-MS-9.pdf | 18 | 18/18 | 18/18 | 0 |  |

### doe-ms-finals

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round Robin Round 2 | ROUND ROBIN 2 | Sample-Rounds_rr2_for_web.pdf | 13 | 25/25 | 25/25 | 4 | 1 stray line(s) |
| Round Robin Round 5 | ROUND ROBIN 5 | Sample-Rounds_rr5_for_web.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Double Elimination Round 1 | DOUBLE ELIMINATION ROUND 1 | Sample-Rounds_de1_for_web.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Double Elimination Round 3 | DOUBLE ELIMINATION ROUND 3 | Sample-Rounds_de3_for_web.pdf | 13 | 25/25 | 25/25 | 1 |  |

## Warnings

Every warning raised while parsing, by round. Question flags are listed with the question id and the PDF page.

**doe-ms-01 Round 1** (Sample-Set-1_m_round01.pdf)

- doe-ms-01-r01-b14 (p. 7) `possible-lost-formatting`: bonus 14: equation or symbol layout may not have survived text extraction
- doe-ms-01-r01-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 2** (Sample-Set-1_m_round02.pdf)

- doe-ms-01-r02-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-ms-01-r02-b08 (p. 4) `possible-lost-formatting`: bonus 8: equation or symbol layout may not have survived text extraction
- doe-ms-01-r02-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 3** (Sample-Set-1_m_round03.pdf)

- doe-ms-01-r03-b07 (p. 4) `possible-lost-formatting`: bonus 7: equation or symbol layout may not have survived text extraction
- doe-ms-01-r03-t22 (p. 11) `possible-lost-formatting`: toss-up 22: equation or symbol layout may not have survived text extraction
- doe-ms-01-r03-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 4** (Sample-Set-1_m_round04.pdf)

- doe-ms-01-r04-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-ms-01-r04-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 5** (Sample-Set-1_m_round05.pdf)

- doe-ms-01-r05-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-ms-01-r05-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction
- doe-ms-01-r05-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 6** (Sample-Set-1_m_round06.pdf)

- doe-ms-01-r06-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-01-r06-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-ms-01-r06-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-ms-01-r06-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 7** (Sample-Set-1_m_round07.pdf)

- doe-ms-01-r07-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-ms-01-r07-t07 (p. 4) `answer-letter-corrected`: toss-up 7: answer "X) BRAIDED" names option Y; letter corrected to match the text
- doe-ms-01-r07-b08 (p. 4) `possible-lost-formatting`: bonus 8: equation or symbol layout may not have survived text extraction
- doe-ms-01-r07-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 9** (Sample-Set-1_m_round09.pdf)

- doe-ms-01-r09-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 10** (Sample-Set-1_m_round10.pdf)

- doe-ms-01-r10-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction
- doe-ms-01-r10-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 12** (Sample-Set-1_m_round12.pdf)

- doe-ms-01-r12-t08 (p. 4) `possible-lost-formatting`: toss-up 8: equation or symbol layout may not have survived text extraction
- doe-ms-01-r12-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 13** (Sample-Set-1_m_round13.pdf)

- doe-ms-01-r13-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-ms-01-r13-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-ms-01-r13-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-ms-01-r13-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-ms-01-r13-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction
- doe-ms-01-r13-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 14** (Sample-Set-1_m_round14.pdf)

- doe-ms-01-r14-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-ms-01-r14-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-ms-01-r14-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-ms-01-r14-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
- doe-ms-01-r14-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 15** (Sample-Set-1_m_round15.pdf)

- doe-ms-01-r15-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 16** (Sample-Set-1_m_round16.pdf)

- doe-ms-01-r16-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 17** (Sample-Set-1_m_round17.pdf)

- doe-ms-01-r17-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-ms-01 Round 18** (Sample-Set-1_m_round18.pdf)

- doe-ms-01-r18-t07 (p. 4) `answer-letter-corrected`: toss-up 7: answer "X) LAVA DOMES" names option W; letter corrected to match the text
- doe-ms-01-r18-b08 (p. 4) `possible-lost-formatting`: bonus 8: equation or symbol layout may not have survived text extraction
- doe-ms-01-r18-b17 (p. 9) `possible-lost-formatting`: bonus 17: equation or symbol layout may not have survived text extraction
- doe-ms-01-r18-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 1** (Sample-Set-2_sample_questions_r1.pdf)

- doe-ms-02-r01-t04 (p. 2) `type-unknown`: toss-up 4: question type not printed; guessed short_answer
- doe-ms-02-r01-b04 (p. 2) `type-unknown`: bonus 4: question type not printed; guessed short_answer
- doe-ms-02-r01-t05 (p. 3) `type-unknown`: toss-up 5: question type not printed; guessed multiple_choice
- doe-ms-02-r01-t06 (p. 3) `type-unknown`: toss-up 6: question type not printed; guessed multiple_choice
- doe-ms-02-r01-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 2** (Sample-Set-2_sample_questions_r2.pdf)

- doe-ms-02-r02-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 3** (Sample-Set-2_sample_questions_r3.pdf)

- doe-ms-02-r03-b02 (p. 1) `number-mismatch`: bonus 2: printed number differs from its position
- doe-ms-02-r03-t08 (p. 4) `possible-lost-formatting`: toss-up 8: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 4** (Sample-Set-2_sample_questions_r4.pdf)

- doe-ms-02-r04-t01 (p. 1) `mc-answer-mismatch`: toss-up 1: answer "Z) A CLASS ONE LEVER" does not match option Z
- doe-ms-02-r04-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 6** (Sample-Set-2_sample_questions_r6.pdf)

- doe-ms-02-r06-b04 (p. 2) `number-mismatch`: bonus 4: printed number differs from its position
- doe-ms-02-r06-b08 (p. 4) `number-mismatch`: bonus 8: printed number differs from its position
- doe-ms-02-r06-t12 (p. 6) `number-mismatch`: toss-up 12: printed number differs from its position
- doe-ms-02-r06-b12 (p. 6) `number-mismatch`: bonus 12: printed number differs from its position
- doe-ms-02-r06-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-ms-02-r06-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 7** (Sample-Set-2_sample_questions_r7.pdf)

- doe-ms-02-r07-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-ms-02-r07-t12 (p. 6) `number-mismatch`: toss-up 12: printed number differs from its position
- doe-ms-02-r07-b12 (p. 6) `number-mismatch`: bonus 12: printed number differs from its position

**doe-ms-02 Round 8** (Sample-Set-2_sample_questions_r8.pdf)

- doe-ms-02-r08-b12 (p. 6) `number-mismatch`: bonus 12: printed number differs from its position

**doe-ms-02 Round 9** (Sample-Set-2_sample_questions_r9.pdf)

- doe-ms-02-r09-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-ms-02 Round 10** (Sample-Set-2_sample_questions_r10.pdf)

- doe-ms-02-r10-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-ms-02-r10-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-ms-02-r10-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 2** (Sample-Set-3_Round-2C-MS.pdf)

- doe-ms-03-r02-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-ms-03-r02-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-ms-03-r02-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 3** (Sample-Set-3_Round-3C-MS.pdf)

- doe-ms-03-r03-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-ms-03-r03-b07 (p. 4) `possible-lost-formatting`: bonus 7: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 4** (Sample-Set-3_Round-4C-MS.pdf)

- doe-ms-03-r04-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-ms-03-r04-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-ms-03-r04-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 6** (Sample-Set-3_Round-6C-MS.pdf)

- doe-ms-03-r06-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-ms-03-r06-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 7** (Sample-Set-3_Round-7C-MS.pdf)

- doe-ms-03-r07-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction
-  (p. 4) `stray-line`: text outside any question: "The toss-up and bonus for Question 8 have been omitted."

**doe-ms-03 Round 8** (Sample-Set-3_Round-8C-MS.pdf)

- doe-ms-03-r08-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-ms-03-r08-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 9** (Sample-Set-3_Round-9C-MS.pdf)

- doe-ms-03-r09-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-03-r09-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 10** (Sample-Set-3_Round-10C-MS.pdf)

- doe-ms-03-r10-t08 (p. 4) `possible-lost-formatting`: toss-up 8: equation or symbol layout may not have survived text extraction
- doe-ms-03-r10-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 11** (Sample-Set-3_Round-11C-MS.pdf)

- doe-ms-03-r11-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-ms-03-r11-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-ms-03-r11-t17 (p. 9) `possible-lost-formatting`: toss-up 17: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 12** (Sample-Set-3_Round-12C-MS.pdf)

- doe-ms-03-r12-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-ms-03-r12-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-ms-03-r12-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 13** (Sample-Set-3_Round-13C-MS.pdf)

- doe-ms-03-r13-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-ms-03-r13-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction
- doe-ms-03-r13-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 14** (Sample-Set-3_Round-14C-MS.pdf)

- doe-ms-03-r14-b24 (p. 12) `possible-lost-formatting`: bonus 24: equation or symbol layout may not have survived text extraction

**doe-ms-03 Round 15** (Sample-Set-3_Round-15C-MS.pdf)

- doe-ms-03-r15-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 1** (Sample-Set-4_Round1.pdf)

- doe-ms-04-r01-t15 (p. 8) `possible-lost-formatting`: toss-up 15: equation or symbol layout may not have survived text extraction
- doe-ms-04-r01-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction
- doe-ms-04-r01-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 2** (Sample-Set-4_Round2.pdf)

- doe-ms-04-r02-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-ms-04-r02-t16 (p. 8) `image-not-extracted`: toss-up 16: the PDF draws an image here that is not in the text
- doe-ms-04-r02-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction
- doe-ms-04-r02-b16 (p. 8) `image-not-extracted`: bonus 16: the PDF draws an image here that is not in the text
- doe-ms-04-r02-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 3** (Sample-Set-4_Round3.pdf)

- doe-ms-04-r03-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 4** (Sample-Set-4_Round4.pdf)

- doe-ms-04-r04-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-ms-04-r04-t21 (p. 11) `choices-missing`: toss-up 21: multiple choice without all four options (W-Z)
- doe-ms-04-r04-t21 (p. 11) `image-not-extracted`: toss-up 21: the PDF draws an image here that is not in the text
- doe-ms-04-r04-t21 (p. 11) `possible-lost-formatting`: toss-up 21: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 5** (Sample-Set-4_Round5.pdf)

- doe-ms-04-r05-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 6** (Sample-Set-4_Round6.pdf)

- doe-ms-04-r06-t02 (p. 1) `image-not-extracted`: toss-up 2: the PDF draws an image here that is not in the text
- doe-ms-04-r06-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-ms-04-r06-t18 (p. 9) `image-not-extracted`: toss-up 18: the PDF draws an image here that is not in the text
- doe-ms-04-r06-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-ms-04-r06-t21 (p. 11) `possible-lost-formatting`: toss-up 21: equation or symbol layout may not have survived text extraction
- doe-ms-04-r06-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 7** (Sample-Set-4_Round7.pdf)

- doe-ms-04-r07-t20 (p. 10) `image-not-extracted`: toss-up 20: the PDF draws an image here that is not in the text
- doe-ms-04-r07-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 8** (Sample-Set-4_Round8.pdf)

- doe-ms-04-r08-t05 (p. 3) `image-not-extracted`: toss-up 5: the PDF draws an image here that is not in the text
- doe-ms-04-r08-t05 (p. 3) `possible-lost-formatting`: toss-up 5: equation or symbol layout may not have survived text extraction
- doe-ms-04-r08-b05 (p. 3) `image-not-extracted`: bonus 5: the PDF draws an image here that is not in the text
- doe-ms-04-r08-b05 (p. 3) `possible-lost-formatting`: bonus 5: equation or symbol layout may not have survived text extraction
- doe-ms-04-r08-b09 (p. 5) `type-mismatch`: bonus 9: printed as short answer but laid out otherwise
- doe-ms-04-r08-b11 (p. 6) `image-not-extracted`: bonus 11: the PDF draws an image here that is not in the text
- doe-ms-04-r08-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 11** (Sample-Set-4_Round11.pdf)

- doe-ms-04-r11-t04 (p. 2) `answer-missing`: toss-up 4: no answer found
- doe-ms-04-r11-t04 (p. 2) `image-not-extracted`: toss-up 4: the PDF draws an image here that is not in the text
- doe-ms-04-r11-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-ms-04-r11-b04 (p. 2) `image-not-extracted`: bonus 4: the PDF draws an image here that is not in the text
- doe-ms-04-r11-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-04-r11-b25 (p. 13) `image-not-extracted`: bonus 25: the PDF draws an image here that is not in the text
- doe-ms-04-r11-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 12** (Sample-Set-4_Round12.pdf)

- doe-ms-04-r12-b10 (p. 5) `image-not-extracted`: bonus 10: the PDF draws an image here that is not in the text
- doe-ms-04-r12-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-ms-04-r12-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-ms-04-r12-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction
- doe-ms-04-r12-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction
- doe-ms-04-r12-t20 (p. 10) `image-not-extracted`: toss-up 20: the PDF draws an image here that is not in the text
- doe-ms-04-r12-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 13** (Sample-Set-4_Round13.pdf)

- doe-ms-04-r13-b05 (p. 3) `image-not-extracted`: bonus 5: the PDF draws an image here that is not in the text
- doe-ms-04-r13-b05 (p. 3) `possible-lost-formatting`: bonus 5: equation or symbol layout may not have survived text extraction
- doe-ms-04-r13-t08 (p. 4) `possible-lost-formatting`: toss-up 8: equation or symbol layout may not have survived text extraction
- doe-ms-04-r13-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-ms-04-r13-t15 (p. 8) `image-not-extracted`: toss-up 15: the PDF draws an image here that is not in the text
- doe-ms-04-r13-t15 (p. 8) `possible-lost-formatting`: toss-up 15: equation or symbol layout may not have survived text extraction
- doe-ms-04-r13-t18 (p. 9) `image-not-extracted`: toss-up 18: the PDF draws an image here that is not in the text
- doe-ms-04-r13-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-ms-04-r13-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 14** (Sample-Set-4_Round14.pdf)

- doe-ms-04-r14-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-ms-04-r14-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-ms-04 Round 16** (Sample-Set-4_Round16.pdf)

- doe-ms-04-r16-t24 (p. 12) `image-not-extracted`: toss-up 24: the PDF draws an image here that is not in the text
- doe-ms-04-r16-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction
- doe-ms-04-r16-b24 (p. 12) `possible-lost-formatting`: bonus 24: equation or symbol layout may not have survived text extraction
- doe-ms-04-r16-b24 (p. 12) `image-not-extracted`: bonus 24: the PDF draws an image here that is not in the text

**doe-ms-04 Round 17** (Sample-Set-4_Round17.pdf)

- doe-ms-04-r17-t09 (p. 5) `type-mismatch`: toss-up 9: printed as short answer but laid out otherwise
- doe-ms-04-r17-b16 (p. 8) `answer-missing`: bonus 16: no answer found
- doe-ms-04-r17-b16 (p. 8) `image-not-extracted`: bonus 16: the PDF draws an image here that is not in the text
- doe-ms-04-r17-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
- doe-ms-04-r17-b20 (p. 10) `answer-missing`: bonus 20: no answer found
- doe-ms-04-r17-b20 (p. 10) `image-not-extracted`: bonus 20: the PDF draws an image here that is not in the text
- doe-ms-04-r17-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction
- doe-ms-04-r17-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 2** (Sample-Set-5_Round2.pdf)

- doe-ms-05-r02-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 3** (Sample-Set-5_Round3.pdf)

- doe-ms-05-r03-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 7** (Sample-Set-5_Round7.pdf)

- doe-ms-05-r07-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 8** (Sample-Set-5_Round8.pdf)

- doe-ms-05-r08-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 12** (Sample-Set-5_Round12.pdf)

- doe-ms-05-r12-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 13** (Sample-Set-5_Round13.pdf)

- doe-ms-05-r13-t01 (p. 1) `possible-lost-formatting`: toss-up 1: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 14** (Sample-Set-5_Round14.pdf)

- doe-ms-05-r14-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction

**doe-ms-05 Round 16** (Sample-Set-5_Round16.pdf)

- doe-ms-05-r16-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-ms-05-r16-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 1** (Sample-Set-6_Round1.pdf)

- doe-ms-06-r01-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 2** (Sample-Set-6_Round2.pdf)

- doe-ms-06-r02-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-06-r02-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 3** (Sample-Set-6_Round3.pdf)

- doe-ms-06-r03-t19 (p. 10) `possible-lost-formatting`: toss-up 19: equation or symbol layout may not have survived text extraction
- doe-ms-06-r03-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 4** (Sample-Set-6_Round4.pdf)

- doe-ms-06-r04-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 5** (Sample-Set-6_Round5.pdf)

- doe-ms-06-r05-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-06-r05-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction
- doe-ms-06-r05-t22 (p. 11) `possible-lost-formatting`: toss-up 22: equation or symbol layout may not have survived text extraction
- doe-ms-06-r05-b24 (p. 12) `possible-lost-formatting`: bonus 24: equation or symbol layout may not have survived text extraction
-  (p. 11) `stray-line`: text outside any question: "1"

**doe-ms-06 Round 6** (Sample-Set-6_Round6.pdf)

- doe-ms-06-r06-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 7** (Sample-Set-6_Round7.pdf)

- doe-ms-06-r07-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-ms-06-r07-b19 (p. 10) `image-not-extracted`: bonus 19: the PDF draws an image here that is not in the text
- doe-ms-06-r07-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction
- doe-ms-06-r07-t20 (p. 10) `image-not-extracted`: toss-up 20: the PDF draws an image here that is not in the text
- doe-ms-06-r07-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 8** (Sample-Set-6_Round8.pdf)

- doe-ms-06-r08-b08 (p. 4) `mc-answer-mismatch`: bonus 8: answer "X) 50%" does not match option X

**doe-ms-06 Round 9** (Sample-Set-6_Round9.pdf)

- doe-ms-06-r09-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-ms-06-r09-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 11** (Sample-Set-6_Round11.pdf)

- doe-ms-06-r11-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-ms-06-r11-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 12** (Sample-Set-6_Round12.pdf)

- doe-ms-06-r12-t10 (p. 5) `choice-letters-fixed`: toss-up 10: option letters misprinted in the PDF; read as W, X, Y, Z in order
- doe-ms-06-r12-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 14** (Sample-Set-6_Round14.pdf)

- doe-ms-06-r14-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-ms-06-r14-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 15** (Sample-Set-6_Round15.pdf)

- doe-ms-06-r15-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-ms-06-r15-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction
- doe-ms-06-r15-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-ms-06 Round 16** (Sample-Set-6_Round16.pdf)

- doe-ms-06-r16-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-ms-06-r16-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-ms-06-r16-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 3** (Sample-Set-7_MS_Round-3.pdf)

- doe-ms-07-r03-t07 (p. 4) `possible-lost-formatting`: toss-up 7: equation or symbol layout may not have survived text extraction
- doe-ms-07-r03-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 4** (Sample-Set-7_MS_Round-4.pdf)

- doe-ms-07-r04-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 6** (Sample-Set-7_MS_Round-6.pdf)

- doe-ms-07-r06-b05 (p. 3) `possible-lost-formatting`: bonus 5: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 8** (Sample-Set-7_MS_Round-8.pdf)

- doe-ms-07-r08-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-ms-07-r08-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 9** (Sample-Set-7_MS_Round-9.pdf)

- doe-ms-07-r09-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 10** (Sample-Set-7_MS_Round-10.pdf)

- doe-ms-07-r10-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 11** (Sample-Set-7_MS_Round-11.pdf)

- doe-ms-07-r11-t07 (p. 4) `possible-lost-formatting`: toss-up 7: equation or symbol layout may not have survived text extraction
- doe-ms-07-r11-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-ms-07-r11-t19 (p. 10) `possible-lost-formatting`: toss-up 19: equation or symbol layout may not have survived text extraction
- doe-ms-07-r11-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 12** (Sample-Set-7_MS_Round-12.pdf)

- doe-ms-07-r12-t21 (p. 11) `possible-lost-formatting`: toss-up 21: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 14** (Sample-Set-7_MS_Round-14.pdf)

- doe-ms-07-r14-t15 (p. 8) `possible-lost-formatting`: toss-up 15: equation or symbol layout may not have survived text extraction

**doe-ms-07 Round 15** (Sample-Set-7_MS_Round-15.pdf)

- doe-ms-07-r15-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction

**doe-ms-08 Round 6** (Sample-Set-8_Round-6-A.pdf)

- doe-ms-08-r06-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction

**doe-ms-08 Round 9** (Sample-Set-8_Round-9-A.pdf)

- doe-ms-08-r09-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction

**doe-ms-08 Round 11** (Sample-Set-8_Round-11-A.pdf)

- doe-ms-08-r11-b07 (p. 4) `possible-lost-formatting`: bonus 7: equation or symbol layout may not have survived text extraction
- doe-ms-08-r11-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
-  (p. 4) `stray-line`: text outside any question: "√(617 + √(48 + √256) )"

**doe-ms-08 Round 13** (Sample-Set-8_Round-13-A.pdf)

- doe-ms-08-r13-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-ms-08 Round 17** (Sample-Set-8_Round-17-A.pdf)

- doe-ms-08-r17-b06 (p. 3) `type-mismatch`: bonus 6: printed as multiple choice but laid out otherwise
- doe-ms-08-r17-t17 (p. 9) `mc-answer-mismatch`: toss-up 17: answer "Y) 2.5" does not match option Y

**doe-ms-09 Round 8** (Sample-Set-9_RegionalMS_8A.pdf)

- doe-ms-09-r08-t03 (p. 2) `type-mismatch`: toss-up 3: printed as short answer but laid out otherwise

**doe-ms-09 Round 11** (Sample-Set-9_RegionalMS_11A.pdf)

- doe-ms-09-r11-b02 (p. 1) `type-unknown`: bonus 2: question type not printed; guessed short_answer

**doe-ms-10 Round 14** (Sample-Set-10_14A_MS_Reg_2016.pdf)

- doe-ms-10-r14-b16 (p. 8) `kind-corrected`: bonus 16: printed under a TOSS-UP marker; it is the bonus of the toss-up before it

**doe-ms-11 Round 1** (Sample-set-11_MS_1.pdf)

- doe-ms-11-r01-b13 (p. 7) `answer-letter-inferred`: bonus 13: answer "IT INCREASES" printed without a letter; it names option W

**doe-ms-11 Round 14** (Sample-set-11_MS_14A.pdf)

- doe-ms-11-r14-t20 (p. 10) `number-mismatch`: toss-up 20: printed number differs from its position
- doe-ms-11-r14-b20 (p. 10) `number-mismatch`: bonus 20: printed number differs from its position
- doe-ms-11-r14-t21 (p. 11) `number-mismatch`: toss-up 21: printed number differs from its position
- doe-ms-11-r14-b21 (p. 11) `number-mismatch`: bonus 21: printed number differs from its position

**doe-ms-12 Round 6** (Sample-Set-12_MSRound-6.pdf)

- doe-ms-12-r06-b12 (p. 6) `type-mismatch`: bonus 12: printed as multiple choice but laid out otherwise

**doe-ms-16 Round 1** (Sample-Set-16_2022-MS-1.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-ms-16 Round 2** (Sample-Set-16_2022-MS-2.pdf)

- doe-ms-16-r02-b17 (p. 17) `answer-letter-corrected`: bonus 17: answer "W) CARBON DIOXIDE" names option X; letter corrected to match the text
-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-ms-16 Round 3** (Sample-Set-16_2022-MS-3.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-ms-16 Round 7** (Sample-Set-16_2022-MS-7.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-ms-finals Round Robin Round 2** (Sample-Rounds_rr2_for_web.pdf)

- doe-ms-finals-r01-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-ms-finals-r01-b05 (p. 3) `choices-reordered`: bonus 5: options printed out of letter order; listed W, X, Y, Z with DOE's letters
- doe-ms-finals-r01-b08 (p. 4) `possible-lost-formatting`: bonus 8: equation or symbol layout may not have survived text extraction
- doe-ms-finals-r01-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
-  (p. 7) `stray-line`: text outside any question: "x⁸x⁴"

**doe-ms-finals Round Robin Round 5** (Sample-Rounds_rr5_for_web.pdf)

- doe-ms-finals-r02-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-ms-finals-r02-t08 (p. 4) `possible-lost-formatting`: toss-up 8: equation or symbol layout may not have survived text extraction
- doe-ms-finals-r02-t16 (p. 8) `category-unknown`: toss-up 16: category "" is missing or unknown
- doe-ms-finals-r02-t16 (p. 8) `type-unknown`: toss-up 16: question type not printed; guessed short_answer
- doe-ms-finals-r02-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction
- doe-ms-finals-r02-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-finals Double Elimination Round 1** (Sample-Rounds_de1_for_web.pdf)

- doe-ms-finals-r03-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-ms-finals Double Elimination Round 3** (Sample-Rounds_de3_for_web.pdf)

- doe-ms-finals-r04-b16 (p. 8) `type-mismatch`: bonus 16: printed as multiple choice but laid out otherwise
