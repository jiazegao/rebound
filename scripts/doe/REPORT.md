# DOE high school sample questions: import report

## Reviewed corrections

Answer-key fixes from `src/core/importers/doeErrata.ts`, applied after parsing:

- `doe-hs-01-r05-t20` → X: Corrected: DOE printed the answer as "W) MERCURY-OXIDE CELLS", but mercury-oxide cells is choice X. (reviewed 2026-11-07)
- `doe-hs-01-r10-t19` → Z: Corrected: DOE printed the answer as "W) WINDS", but winds is choice Z. (reviewed 2026-11-07)
- `doe-hs-05-r14-b07` → accept 1: Corrected: DOE printed "(ACCEPT: 2)", but epilimnion is choice 1. Choice 2 is the hypolimnion, the deep layer that a stratified lake cuts off from the air. (reviewed 2026-12-24)

## Answers DOE gets wrong

From `src/core/importers/doeKeys.ts`: 81 answers replaced, 15 marked doubtful and 6 marked out of date, after a check by AI models (the note under each answer says so).

- `doe-hs-01-r13-t19`: DOE X) MICROSCALE → W) MESOSCALE (checked 2026-12-24)
- `doe-hs-01-r14-b19`: DOE Y) SOUTHWESTERLY → X) SOUTHEASTERLY (checked 2026-12-24)
- `doe-hs-01-r14-t25`: DOE MATRIX → INTERMEMBRANE SPACE (ACCEPT: SPACE BETWEEN THE INNER AND OUTER MEMBRANES) (checked 2026-12-24)
- `doe-hs-01-r16-b21`: DOE 200 (Solution: λ_(max) = 3 × 10⁶/15,000 K = 200 nm) → 193 (checked 2026-12-24)
- `doe-hs-01-r17-b21`: DOE 114 (Solution: 3.26 × 35.00 = 114.1) → 114,100 (ACCEPT: 114,155, 114,170, 114,000) (checked 2026-12-24)
- `doe-hs-01-r17-t21`: DOE HYDROGEN; HELIUM; CARBON → OXYGEN; HELIUM; HYDROGEN (checked 2026-12-24)
- `doe-hs-02-r01-b11`: DOE W) AMPHIBOLITE → Y) SCHIST (checked 2026-12-24)
- `doe-hs-02-r01-t02`: DOE W) BERYLLIUM FLUORIDE → Z) SILVER BROMIDE (checked 2026-12-24)
- `doe-hs-02-r01-t19`: DOE Z) LEAVING SOME WATER IN THE RECEIVING ERLENMEYER FLASK BEFORE ADDING THE ACID → Y) NOT READING FROM THE BOTTOM OF THE MENISCUS WHEN READING THE BURETTE (checked 2026-12-24)
- `doe-hs-02-r02-b07`: DOE TEMPERATURE CHANGE AND ENTHALPY OF VAPORIZATION (ACCEPT: HEAT OF VAPORIZATION) → doubtful (checked 2026-12-24)
- `doe-hs-02-r03-b18`: DOE 1) 2, 2) 3, 3) 2, 4) 5 → 2; 4; 2; 5 (ACCEPT: 1) 2; 2) 4; 3) 2; 4) 5) (checked 2026-12-24)
- `doe-hs-02-r08-b11`: DOE 0.89 → 0.65 (checked 2026-12-24)
- `doe-hs-02-r09-b19`: DOE 0 → 90,000 (ACCEPT: 9 × 10⁴) (checked 2026-12-24)
- `doe-hs-02-r13-b17`: DOE 4, 2, 3, 1 → doubtful (checked 2026-12-24)
- `doe-hs-02-r14-b07`: DOE 4P, 4D, 4F, 2P (DO NOT ACCEPT: 4S AND 2S) → P SUBLEVELS (ACCEPT: P, ANY P SUBLEVEL, P ORBITALS, 3P, 4P, 5P, ETC.) (checked 2026-12-24)
- `doe-hs-02-r14-t15`: DOE 1, 2, 3, 4 (ACCEPT: FRESH SNOW, OLD SNOW, WATER AT A SMALL ZENITH ANGLE, SHORT GRASS) → 1; 2; 4; 3 (ACCEPT: FRESH SNOW; OLD SNOW; SHORT GRASS; WATER AT A SMALL ZENITH ANGLE, FRESH SNOW; OLD SNOW; SHORT GRASS; WATER) (checked 2026-12-24)
- `doe-hs-02-r15-t17`: DOE FREQUENCY → VOLTAGE (ACCEPT: CURRENT, RESISTANCE, RESISTANCE OF THE CONDUCTOR) (checked 2026-12-24)
- `doe-hs-02-r15-t23`: DOE Z) K → X) F (checked 2026-12-24)
- `doe-hs-03-r04-t17`: DOE RED → BLUE (checked 2026-12-24)
- `doe-hs-03-r11-b10`: DOE X) DESCENDING LIMB OF THE LOOP OF HENLE → Y) PROXIMAL CONVOLUTED TUBULE (checked 2026-12-24)
- `doe-hs-03-r15-t21`: DOE ULTRAVIOLET (ACCEPT: UV) → VISIBLE (ACCEPT: VISIBLE LIGHT, OPTICAL) (checked 2026-12-24)
- `doe-hs-04-r03-b17`: DOE W) PURCHASE A DRYER MODEL THAT HAS AN ENERGY STAR LABEL* [*NOTE: THERE ARE NO ENERGY STAR DRYERS- SEE WWW.ENERGYSTAR.GOV] → out of date (checked 2026-12-24)
- `doe-hs-04-r04-b18`: DOE W) COLLIDING AIR MASSES → Z) STEADY WIND BLOWING FROM EAST TO WEST (checked 2026-12-24)
- `doe-hs-04-r05-t07`: DOE W) UNITED STATES → doubtful (checked 2026-12-24)
- `doe-hs-04-r06-t17`: DOE W) CRUST → X) MANTLE (checked 2026-12-24)
- `doe-hs-04-r09-t09`: DOE X) COAL → out of date (checked 2026-12-24)
- `doe-hs-04-r10-t20`: DOE ULNAR → RADIAL (ACCEPT: RADIAL NERVE, SUPERFICIAL BRANCH OF THE RADIAL NERVE) (checked 2026-12-24)
- `doe-hs-04-r12-t04`: DOE Y) CLUSTER → X) STRATIFIED RANDOM (checked 2026-12-24)
- `doe-hs-04-r14-t04`: DOE IgA → IgG (ACCEPT: IMMUNOGLOBULIN G) (checked 2026-12-24)
- `doe-hs-04-r17-t12`: DOE W) NORTH AMERICA, ALONG THE EASTERN COAST OF MAINE → Z) ASIA, ALONG THE WESTERN COAST OF INDIA (checked 2026-12-24)
- `doe-hs-05-r01-b14`: DOE NATURAL GAS, KEROSENE, WOOD, COAL (ACCEPT: 3, 4, 1, 2) → KEROSENE; WOOD; NATURAL GAS; COAL (ACCEPT: 4; 1; 3; 2, KEROSENE; WOOD; COAL; NATURAL GAS, 4; 1; 2; 3) (checked 2026-12-24)
- `doe-hs-05-r01-t12`: DOE CENTER (ACCEPT: MIDDLE) → OUTER EDGE (ACCEPT: EDGE, OUTSIDE, PERIMETER, FARTHEST FROM THE CENTER) (checked 2026-12-24)
- `doe-hs-05-r02-b16`: DOE H₂, B₂, ClBr (ACCEPT: 1, 2, AND 3) → H₂ AND B₂ (ACCEPT: 1 AND 2) (checked 2026-12-24)
- `doe-hs-05-r03-b22`: DOE MUSCULAR CONTRACTION (ACCEPT: 4) → doubtful (checked 2026-12-24)
- `doe-hs-05-r03-b23`: DOE 25 → 0.025 (checked 2026-12-24)
- `doe-hs-05-r03-t19`: DOE FRANCE → out of date (checked 2026-12-24)
- `doe-hs-05-r06-b17`: DOE PECCARIES, CAMELS, AND GOATS (ACCEPT: 1, 2, AND 3) → PECCARIES; CAMELS; GOATS; BISON (ACCEPT: 1; 2; 3; 4) (checked 2026-12-24)
- `doe-hs-05-r06-t12`: DOE W) DRY → Y) PRIMARY (checked 2026-12-24)
- `doe-hs-05-r07-b04`: DOE -277,500; SPONTANEOUS [NOTE: read (g) as GASEOUS; (l) = LIQUID] → -257,220; SPONTANEOUS (ACCEPT: -257,000; SPONTANEOUS, -257,770; SPONTANEOUS) (checked 2026-12-24)
- `doe-hs-05-r08-b03`: DOE REVERSE → NORMAL (ACCEPT: NORMAL FAULT) (checked 2026-12-24)
- `doe-hs-05-r09-b20`: DOE PSEUDOCOELOM → COELOM (ACCEPT: TRUE COELOM) (checked 2026-12-24)
- `doe-hs-05-r09-t02`: DOE Z) DROUGHT → W) HURRICANES (checked 2026-12-24)
- `doe-hs-05-r12-b15`: DOE MANGANESE, MAGNESIUM, AND SELENIUM (ACCEPT: 1, 2, AND 5) → MANGANESE AND SELENIUM (ACCEPT: 1 AND 5) (checked 2026-12-24)
- `doe-hs-05-r12-b20`: DOE WESTERN GARTER SNAKE, WOODCHUCK, LITTLE BROWN BAT (ACCEPT: 1, 2, AND 5) → doubtful (checked 2026-12-24)
- `doe-hs-05-r13-b11`: DOE MOLECULAR OXYGEN, CARBON TETRACHLORIDE, CHLOROFORM, WATER, SODIUM CHLORIDE (ACCEPT: 4, 1, 5, 2, 3) → MOLECULAR OXYGEN; CHLOROFORM; CARBON TETRACHLORIDE; WATER; SODIUM CHLORIDE (ACCEPT: 4; 5; 1; 2; 3) (checked 2026-12-24)
- `doe-hs-05-r14-b01`: DOE ELECTRON CAPTURE, ARGON-37 → POSITRON EMISSION; ARGON-37 (ACCEPT: BETA PLUS DECAY; ARGON-37, BETA PLUS; ARGON-37) (checked 2026-12-24)
- `doe-hs-05-r15-b21`: DOE 70 → 20 (checked 2026-12-24)
- `doe-hs-06-r03-t07`: DOE X) THEY HAVE A WELL-DEVELOPED VASCULAR SYSTEM → W) THEY DO NOT HAVE TRUE ROOTS (checked 2026-12-24)
- `doe-hs-06-r07-t03`: DOE W) FLUORINE → Z) CHLORINE (checked 2026-12-24)
- `doe-hs-06-r10-t02`: DOE W) WHERE DNA REPLICATION BEGINS, FOUND ON THE DNA TEMPLATE → X) WHERE TRANSCRIPTION BEGINS, FOUND ON THE DNA (checked 2026-12-24)
- `doe-hs-06-r11-b17`: DOE 3.2 → 4.2 (checked 2026-12-24)
- `doe-hs-06-r12-b25`: DOE X) THE INSIDE OF THE CELL IS HYPOTONIC TO THE OUTSIDE OF THE CELL, SO WATER ENTERS THE CELL THROUGH OSMOSIS → W) THE INSIDE OF THE CELL IS HYPERTONIC COMPARED TO THE OUTSIDE OF THE CELL, SO WATER ENTERS THE CELL THROUGH OSMOSIS (checked 2026-12-24)
- `doe-hs-06-r13-b08`: DOE 10 → 5 (checked 2026-12-24)
- `doe-hs-06-r13-b09`: DOE -5 → 5 (ACCEPT: +5) (DO NOT ACCEPT: -5) (checked 2026-12-24)
- `doe-hs-07-r01-t19`: DOE W) THEY HAVE A SACCHARIDE CELL COVERING → X) THEY CONTAIN CAROTENOIDS, AS WELL AS CHLOROPHYLL a AND b (checked 2026-12-24)
- `doe-hs-07-r03-b11`: DOE Y) HYPER-OSMOREGULATION, BODY FLUID OSMOLARITY IS KEPT HIGHER THAN OSMOLARITY OF SALINE IN WHICH THEY ARE SWIMMING → W) OSMOCONFORMATION, BODY FLUID OSMOLARITY IS EQUIVALENT TO OSMOLARITY OF SALINE IN WHICH THEY ARE SWIMMING (checked 2026-12-24)
- `doe-hs-07-r08-b02`: DOE 4 → 6 (checked 2026-12-24)
- `doe-hs-07-r08-t08`: DOE ACETIC ACID (ACCEPT: ETHANOIC ACID) → ACETYL-COA (ACCEPT: ACETYL COENZYME A) (checked 2026-12-24)
- `doe-hs-07-r09-t04`: DOE Z) 95% → out of date (checked 2026-12-24)
- `doe-hs-07-r10-t03`: DOE Y) 10% → doubtful (checked 2026-12-24)
- `doe-hs-07-r10-t16`: DOE W) GASEOUS DIFFUSION → out of date (checked 2026-12-24)
- `doe-hs-07-r13-t20`: DOE Y) FOUR TIMES AS MUCH → doubtful (checked 2026-12-24)
- `doe-hs-07-r17-b03`: DOE Y) 90° → doubtful (checked 2026-12-24)
- `doe-hs-08-r02-b12`: DOE 3, 4, 2, 1 (ACCEPT: PETROLEUM, HYDROPOWER, NUCLEAR, COAL) → out of date (checked 2026-12-24)
- `doe-hs-08-r05-t19`: DOE 1, 2, AND 3 (ACCEPT: ALL OF THEM) → 1 AND 2 (ACCEPT: PHOTON AND GLUON) (checked 2026-12-24)
- `doe-hs-08-r09-b11`: DOE PSEUDOCOELOM → COELOM (ACCEPT: TRUE COELOM) (checked 2026-12-24)
- `doe-hs-08-r10-t16`: DOE X) 50% → Z) 90% (checked 2026-12-24)
- `doe-hs-08-r12-t23`: DOE W) SPHALERITE → Z) GARNET (checked 2026-12-24)
- `doe-hs-08-r13-t11`: DOE Y) CHERT NODULES → doubtful (checked 2026-12-24)
- `doe-hs-08-r14-t07`: DOE 7300 → 8500 (checked 2026-12-24)
- `doe-hs-08-r16-t17`: DOE W) FREQUENCY MODULATION → doubtful (checked 2026-12-24)
- `doe-hs-08-r17-b03`: DOE 3 (ACCEPT: INCREASING THE RATE CONSTANT) → NONE (ACCEPT: NONE OF THEM, ZERO) (checked 2026-12-24)
- `doe-hs-09-r06-b04`: DOE VISIBLE AND INFRARED → BLUE AND RED (ACCEPT: BLUE LIGHT AND RED LIGHT) (checked 2026-12-24)
- `doe-hs-09-r17-t23`: DOE 1, 2, 3 → 1 AND 3 (checked 2026-12-24)
- `doe-hs-10-r13-b12`: DOE 1 AND 3 → 3 (ACCEPT: 3 ONLY, ELECTRON TRANSPORT CHAIN) (checked 2026-12-24)
- `doe-hs-11-r11-b20`: DOE 30 → 29 (checked 2026-12-24)
- `doe-hs-11-r12-b13`: DOE 5 → 20 (checked 2026-12-24)
- `doe-hs-11-r12-b19`: DOE 1 → 1 AND 2 (checked 2026-12-24)
- `doe-hs-11-r12-t02`: DOE 1 → 1 AND 3 (ACCEPT: ANGULAR VELOCITY AND RADIAL VELOCITY) (checked 2026-12-24)
- `doe-hs-11-r13-t12`: DOE X) BENZOIC ACID → W) BENZENE (checked 2026-12-24)
- `doe-hs-11-r15-t22`: DOE 1 AND 2 → ALL (ACCEPT: ALL OF THEM, ALL THREE, 1; 2; 3, ELECTRON; PION; GLUON) (checked 2026-12-24)
- `doe-hs-11-r16-t06`: DOE W) EASIER TO OXIDIZE → doubtful (checked 2026-12-24)
- `doe-hs-12-r03-b12`: DOE 2 AND 3 → doubtful (checked 2026-12-24)
- `doe-hs-12-r04-b10`: DOE 3 → 2 AND 3 (ACCEPT: FLUORINE-18 AND FLUORINE-19) (checked 2026-12-24)
- `doe-hs-12-r07-t21`: DOE 1, 3, 2 → 1; 2; 3 (ACCEPT: LITHIUM; OXYGEN; SULFUR) (checked 2026-12-24)
- `doe-hs-12-r09-t09`: DOE W) 1 → X) 15 (checked 2026-12-24)
- `doe-hs-12-r10-b11`: DOE 2 AND 3 → 2 (ACCEPT: 2 ONLY) (checked 2026-12-24)
- `doe-hs-12-r13-b07`: DOE Y) WATER GAINS ENTROPY, BUT LOSES ENTHALPY AND GIBBS FREE ENERGY → doubtful (checked 2026-12-24)
- `doe-hs-12-r14-b08`: DOE 1.5 → -1.5 (ACCEPT: A DROP OF 1.5) (checked 2026-12-24)
- `doe-hs-12-r17-b08`: DOE ALL → 1 AND 3 (checked 2026-12-24)
- `doe-hs-14-r08-b06`: DOE 1, 3 → 3 (ACCEPT: 3 ONLY) (checked 2026-12-24)
- `doe-hs-14-r08-t22`: DOE 1, 3 → ALL (ACCEPT: ALL OF THEM, ALL THREE, 1; 2; 3) (checked 2026-12-24)
- `doe-hs-15-r05-b23`: DOE W) POLYPHYLETIC → X) MONOPHYLETIC (checked 2026-12-24)
- `doe-hs-15-r07-b05`: DOE ALL → 2 (ACCEPT: TYPE I DIABETES, TYPE 1 DIABETES) (checked 2026-12-24)
- `doe-hs-15-r11-b07`: DOE 1 → NONE (ACCEPT: NONE OF THEM, ZERO) (checked 2026-12-24)
- `doe-hs-15-r11-b15`: DOE Z) OUTER CORONA → doubtful (checked 2026-12-24)
- `doe-hs-16-r08-b10`: DOE ALL (yes, ethylene really is a correct answer) → 2 AND 3 (ACCEPT: AUXINS AND GIBBERELLINS) (checked 2026-12-24)
- `doe-hs-16-r10-t03`: DOE W) RUBIDIUM AND CHLORINE → doubtful (checked 2026-12-24)
- `doe-hs-17-r05-b16`: DOE 1, 2, 3 → 2; 1; 3 (ACCEPT: SULFUR; PHOSPHORUS; CHLORINE) (checked 2026-12-24)
- `doe-hs-17-r06-t12`: DOE 26 → 21√3 (checked 2026-12-24)
- `doe-hs-17-r07-b11`: DOE Z) AN OLIGOTROPHIC LAKE → W) A NUTRIENT-RICH, EUTROPHIC LAKE (checked 2026-12-24)
- `doe-hs-17-r08-b12`: DOE 1 → 2 (checked 2026-12-24)

Generated by `npm run data:build` (scripts/doe/build.ts) from the PDFs listed in `scripts/doe/manifest.json` (source page: https://science.osti.gov/wdts/nsb/Regional-Competitions/Resources/HS-Sample-Questions). Questions: U.S. Department of Energy, public domain; credit and link the DOE Office of Science.

Totals: 257 of 257 round PDFs parsed, 6012 toss-ups, 6012 bonuses, 12024 questions with category, type and answer (100.0%).

"Expected" assumes the packet size of the year: 25 toss-ups/bonuses per round through 2013, 23 for 2014-2020 and 18 for the 2021-2022 virtual sets. "Complete" counts questions that have a mapped category, a printed type and an answer, as a share of the expected number.

## Sets

| Set | Year | Rounds | Toss-ups (parsed/expected) | Bonuses (parsed/expected) | Complete | Flagged questions | Warnings |
|---|---|---|---|---|---|---|---|
| doe-hs-01 | 2009 | 17/17 | 425/425 | 425/425 | 100.0% | 39 | 35 |
| doe-hs-02 | 2012 | 15/15 | 375/375 | 375/375 | 100.0% | 45 | 34 |
| doe-hs-03 | 2007 | 17/17 | 425/425 | 425/425 | 100.0% | 37 | 33 |
| doe-hs-04 | 2011 | 17/17 | 425/425 | 425/425 | 100.0% | 67 | 120 |
| doe-hs-05 | 2011 | 15/15 | 375/375 | 375/375 | 100.0% | 44 | 26 |
| doe-hs-06 | 2012 | 15/15 | 375/375 | 375/375 | 100.0% | 46 | 75 |
| doe-hs-07 | 2013 | 17/17 | 425/425 | 425/425 | 100.0% | 55 | 39 |
| doe-hs-08 | 2014 | 17/17 | 391/391 | 391/391 | 100.0% | 40 | 23 |
| doe-hs-09 | 2015 | 17/17 | 391/391 | 391/391 | 100.0% | 6 | 4 |
| doe-hs-10 | 2016 | 17/17 | 391/391 | 391/391 | 100.0% | 2 | 1 |
| doe-hs-11 | 2017 | 17/17 | 391/391 | 391/391 | 100.0% | 9 | 1 |
| doe-hs-12 | 2018 | 17/17 | 391/391 | 391/391 | 100.0% | 8 | 0 |
| doe-hs-13 | 2019 | 9/9 | 207/207 | 207/207 | 100.0% | 0 | 0 |
| doe-hs-14 | 2019 | 8/8 | 184/184 | 184/184 | 100.0% | 2 | 0 |
| doe-hs-15 | 2020 | 17/17 | 391/391 | 391/391 | 100.0% | 4 | 0 |
| doe-hs-16 | 2021 | 10/10 | 180/180 | 180/180 | 100.0% | 2 | 0 |
| doe-hs-17 | 2022 | 15/15 | 270/270 | 270/270 | 100.0% | 4 | 15 |

## Questions by subject

| Set | biology | chemistry | earth_space | energy | math | physics | general_science | computer_science | physical_science |
|---|---|---|---|---|---|---|---|---|---|
| doe-hs-01 | 152 | 146 | 204 |  | 110 | 136 | 102 |  |  |
| doe-hs-02 | 156 | 144 | 120 | 90 | 120 | 120 |  |  |  |
| doe-hs-03 | 148 | 146 | 206 |  | 102 | 148 | 100 |  |  |
| doe-hs-04 | 134 | 134 | 170 | 104 | 170 | 138 |  |  |  |
| doe-hs-05 | 150 | 120 | 116 | 90 | 130 | 144 |  |  |  |
| doe-hs-06 | 148 | 122 | 150 | 88 | 122 | 120 |  |  |  |
| doe-hs-07 | 170 | 144 | 136 | 102 | 136 | 162 |  |  |  |
| doe-hs-08 | 164 | 156 | 122 | 102 | 130 | 108 |  |  |  |
| doe-hs-09 | 136 | 136 | 134 | 102 | 136 | 138 |  |  |  |
| doe-hs-10 | 130 | 134 | 140 | 102 | 136 | 140 |  |  |  |
| doe-hs-11 | 134 | 136 | 136 | 102 | 136 | 138 |  |  |  |
| doe-hs-12 | 136 | 136 | 136 | 102 | 136 | 136 |  |  |  |
| doe-hs-13 | 72 | 72 | 72 | 54 | 72 | 72 |  |  |  |
| doe-hs-14 | 64 | 64 | 64 | 48 | 64 | 64 |  |  |  |
| doe-hs-15 | 136 | 136 | 136 | 102 | 136 | 136 |  |  |  |
| doe-hs-16 | 60 | 60 | 60 | 60 | 60 | 60 |  |  |  |
| doe-hs-17 | 90 | 90 | 90 | 90 | 90 | 90 |  |  |  |

Printed categories and where they were mapped:

- BIOLOGY → biology: 1222
- CHEMISTRY → chemistry: 1110
- PHYSICS → physics: 1076
- MATH → math: 1020
- Physics → physics: 974
- Chemistry → chemistry: 966
- Math → math: 966
- Biology → biology: 958
- Earth and Space → earth_space: 832
- EARTH AND SPACE → earth_space: 812
- Energy → energy: 764
- ENERGY → energy: 574
- ASTRONOMY → earth_space: 206
- EARTH SCIENCE → earth_space: 204
- GENERAL SCIENCE → general_science: 202
- Earth & Space → earth_space: 136
- EARTH ANDE SPACE → earth_space: 2

## Topics

Topics, concepts and Energy cross-subjects come from the rule-based tagger in `src/core/tagging.ts` (weighted keyword rules per topic; no network, no AI) and the subject map in `src/core/taxonomy.ts`. A question gets no topic rather than a guess when no rule scores high enough; legacy subjects (202 General Science questions) get none. Questions per topic are also in `public/data/doe/catalog.json`.

Coverage: 11451 of 11822 core-subject questions have a topic (96.9%).

| Subject | Questions | With a topic | Untagged | Coverage |
|---|---|---|---|---|
| Biology | 2180 | 2160 | 20 | 99.1% |
| Chemistry | 2076 | 1998 | 78 | 96.2% |
| Earth and Space | 2192 | 2141 | 51 | 97.7% |
| Energy | 1338 | 1244 | 94 | 93.0% |
| Math | 1986 | 1900 | 86 | 95.7% |
| Physics | 2050 | 2008 | 42 | 98.0% |

### Questions per topic

| Subject | Topic | Questions | Share of subject | With concepts |
|---|---|---|---|---|
| Biology | Cells and membranes (`biology.cells-membranes`) | 189 | 8.7% | – |
| Biology | Biochemistry and metabolism (`biology.biochemistry-metabolism`) | 275 | 12.6% | 263 |
| Biology | Molecular biology and biotechnology (`biology.molecular-biotech`) | 208 | 9.5% | – |
| Biology | Genetics (`biology.genetics`) | 123 | 5.6% | – |
| Biology | Evolution and classification (`biology.evolution-classification`) | 83 | 3.8% | – |
| Biology | Ecology (`biology.ecology`) | 97 | 4.4% | – |
| Biology | Animal physiology (`biology.animal-physiology`) | 458 | 21.0% | 452 |
| Biology | Plant biology (`biology.plant-biology`) | 222 | 10.2% | – |
| Biology | Microbiology and immunology (`biology.microbiology-immunology`) | 187 | 8.6% | – |
| Biology | Development (`biology.development`) | 47 | 2.2% | – |
| Biology | Organism diversity (`biology.organism-diversity`) | 271 | 12.4% | 258 |
| Chemistry | Atomic structure (`chemistry.atomic-structure`) | 168 | 8.1% | – |
| Chemistry | Periodic trends (`chemistry.periodic-trends`) | 96 | 4.6% | – |
| Chemistry | Bonding and geometry (`chemistry.bonding-geometry`) | 344 | 16.6% | 327 |
| Chemistry | Stoichiometry and solutions (`chemistry.stoichiometry-solutions`) | 170 | 8.2% | – |
| Chemistry | Gases (`chemistry.gases`) | 134 | 6.5% | – |
| Chemistry | Thermochemistry (`chemistry.thermochemistry`) | 132 | 6.4% | – |
| Chemistry | Kinetics (`chemistry.kinetics`) | 75 | 3.6% | – |
| Chemistry | Equilibrium (`chemistry.equilibrium`) | 47 | 2.3% | – |
| Chemistry | Acids and bases (`chemistry.acids-bases`) | 196 | 9.4% | – |
| Chemistry | Electrochemistry (`chemistry.electrochemistry`) | 100 | 4.8% | – |
| Chemistry | Organic chemistry (`chemistry.organic`) | 374 | 18.0% | 369 |
| Chemistry | Nuclear chemistry (`chemistry.nuclear`) | 37 | 1.8% | – |
| Chemistry | Lab and descriptive chemistry (`chemistry.lab-descriptive`) | 125 | 6.0% | – |
| Earth and Space | Minerals and rocks (`earth_space.minerals-rocks`) | 293 | 13.4% | 285 |
| Earth and Space | Plate tectonics and structure (`earth_space.tectonics-structure`) | 197 | 9.0% | – |
| Earth and Space | Earth's interior (`earth_space.earth-interior`) | 58 | 2.6% | – |
| Earth and Space | Surface processes and hydrology (`earth_space.surface-hydrology`) | 201 | 9.2% | – |
| Earth and Space | Geologic time and fossils (`earth_space.geologic-time-fossils`) | 89 | 4.1% | – |
| Earth and Space | Meteorology and climate (`earth_space.meteorology-climate`) | 304 | 13.9% | 284 |
| Earth and Space | Oceanography (`earth_space.oceanography`) | 161 | 7.3% | – |
| Earth and Space | Solar system (`earth_space.solar-system`) | 324 | 14.8% | 306 |
| Earth and Space | Stars (`earth_space.stars`) | 281 | 12.8% | – |
| Earth and Space | Galaxies and cosmology (`earth_space.galaxies-cosmology`) | 99 | 4.5% | – |
| Earth and Space | Observational astronomy (`earth_space.observational-astronomy`) | 134 | 6.1% | – |
| Energy | Energy conversion and efficiency (`energy.conversion-efficiency`) | 124 | 9.3% | – |
| Energy | Fossil fuels (`energy.fossil-fuels`) | 162 | 12.1% | 151 |
| Energy | Nuclear fission and fusion (`energy.nuclear-energy`) | 130 | 9.7% | – |
| Energy | Solar (`energy.solar`) | 54 | 4.0% | – |
| Energy | Wind, hydro, geothermal and biomass (`energy.renewables`) | 116 | 8.7% | – |
| Energy | Storage, batteries and hydrogen (`energy.storage-hydrogen`) | 99 | 7.4% | – |
| Energy | Grid and transmission (`energy.grid-transmission`) | 47 | 3.5% | – |
| Energy | Energy data and units (`energy.data-units`) | 94 | 7.0% | – |
| Energy | DOE labs, facilities and research programs (`energy.doe-labs`) | 418 | 31.2% | 384 |
| Math | Mental arithmetic (`math.arithmetic`) | 94 | 4.7% | – |
| Math | Algebra (`math.algebra`) | 519 | 26.1% | 456 |
| Math | Plane and solid geometry (`math.geometry`) | 388 | 19.5% | 387 |
| Math | Trigonometry (`math.trigonometry`) | 110 | 5.5% | – |
| Math | Sequences, series and logarithms (`math.sequences-logs`) | 126 | 6.3% | – |
| Math | Vectors, matrices and complex numbers (`math.vectors-matrices-complex`) | 109 | 5.5% | – |
| Math | Calculus (`math.calculus`) | 186 | 9.4% | – |
| Math | Probability and combinatorics (`math.probability-combinatorics`) | 123 | 6.2% | – |
| Math | Statistics (`math.statistics`) | 70 | 3.5% | – |
| Math | Number theory (`math.number-theory`) | 175 | 8.8% | – |
| Physics | Kinematics and forces (`physics.kinematics-forces`) | 383 | 18.7% | 354 |
| Physics | Work, energy and momentum (`physics.work-energy-momentum`) | 108 | 5.3% | – |
| Physics | Rotation and gravitation (`physics.rotation-gravitation`) | 153 | 7.5% | – |
| Physics | Oscillations, waves and sound (`physics.waves-sound`) | 156 | 7.6% | – |
| Physics | Optics (`physics.optics`) | 150 | 7.3% | – |
| Physics | Thermodynamics (`physics.thermodynamics`) | 136 | 6.6% | – |
| Physics | Electrostatics and circuits (`physics.electrostatics-circuits`) | 354 | 17.3% | 340 |
| Physics | Magnetism and induction (`physics.magnetism-induction`) | 121 | 5.9% | – |
| Physics | Fluids (`physics.fluids`) | 67 | 3.3% | – |
| Physics | Relativity and quantum (`physics.relativity-quantum`) | 148 | 7.2% | – |
| Physics | Nuclear and particle physics (`physics.nuclear-particle`) | 232 | 11.3% | – |

### Concepts

Concept lists exist for the most frequent topics of each subject; a question gets up to three concepts of its own topic. Counts are questions per concept (a question can count for several).

- **Biochemistry and metabolism** (263 of 275 questions with a concept): Carbohydrates 52; Lipids 18; Amino acids and protein structure 58; Enzymes and their regulation 59; Glycolysis and fermentation 39; Krebs cycle and oxidative phosphorylation 46; Light reactions of photosynthesis 34; Calvin cycle and carbon fixation 23; ATP and bioenergetics 33; Vitamins and cofactors 20
- **Animal physiology** (452 of 458 questions with a concept): Neurons and the nervous system 101; Hormones and the endocrine system 108; Heart, blood and circulation 94; Lungs and gas exchange 41; Digestion and nutrition 64; Kidneys and osmoregulation 35; Muscles, bones and joints 104; Sense organs 29; Reproductive physiology 21; Homeostasis and thermoregulation 17; Tissues, skin and human disease 43
- **Organism diversity** (258 of 271 questions with a concept): Sponges and cnidarians 19; Flatworms, roundworms and annelids 16; Mollusks 28; Arthropods and insects 64; Echinoderms and invertebrate chordates 18; Fishes 30; Amphibians and reptiles 26; Birds 27; Mammals 43; Fungi and lichens 26; Protists and algae 26; Symmetry, body cavities and body plans 20
- **Bonding and geometry** (327 of 344 questions with a concept): Lewis structures, octets and formal charge 31; VSEPR and molecular geometry 77; Hybridization and sigma and pi bonds 47; Bond and molecular polarity 37; Intermolecular forces 56; Ionic and metallic bonding 56; Molecular orbitals and bond order 40; Crystal structures and solids 49; Coordination compounds 18
- **Organic chemistry** (369 of 374 questions with a concept): Alkanes, alkenes and alkynes 139; Aromatic compounds 39; Functional groups 146; Naming organic compounds 83; Isomers and stereochemistry 50; Substitution and elimination reactions 38; Addition and named reactions 26; Polymers 24; Biomolecules 34; Identification tests and spectra 13
- **Kinematics and forces** (354 of 383 questions with a concept): Motion in one dimension 183; Projectile motion 50; Vectors and relative motion 20; Newton's laws 109; Friction 83; Inclines, pulleys and tension 42; Static equilibrium 26; Elasticity and materials 17
- **Electrostatics and circuits** (340 of 354 questions with a concept): Charge and Coulomb's law 71; Electric fields and Gauss's law 70; Electric potential and potential energy 50; Capacitors and dielectrics 77; Current, resistance and Ohm's law 133; Series and parallel circuits 86; Electric power and energy 68; RC and AC circuits 15; Meters, batteries and circuit components 80
- **Minerals and rocks** (285 of 293 questions with a concept): Mineral identification 95; Silicate minerals 90; Carbonates, oxides and other non-silicates 65; Igneous rocks 98; Sedimentary rocks 78; Metamorphic rocks 52; The rock cycle 7; Crystal systems and structure 22; Ores and gems 11
- **Meteorology and climate** (284 of 304 questions with a concept): Layers and composition of the atmosphere 54; Clouds and precipitation 69; Humidity, lapse rates and stability 42; Air masses and fronts 31; Thunderstorms, tornadoes and hurricanes 45; Winds and global circulation 62; Greenhouse effect and climate change 40; Climate zones and classification 37; El Niño and climate oscillations 8; Weather instruments and forecasting 16; Ice ages and past climates 7
- **Solar system** (306 of 324 questions with a concept): Terrestrial planets 72; Giant planets and rings 81; Moons of the planets 22; Earth's Moon, phases and eclipses 61; Asteroids, comets and meteors 66; Pluto and dwarf planets 8; Orbits and Kepler's laws 91; Formation of the solar system 4; Space missions 25; Seasons and Earth's motions 23; Magnetospheres and aurorae 14
- **Fossil fuels** (151 of 162 questions with a concept): Coal 39; Crude oil and refining 45; Natural gas and methane hydrates 51; Fracking, shale and oil sands 10; Formation, reservoirs and extraction 9; Gasoline, diesel and fuel properties 36; Emissions and pollution control 14; Carbon capture and sequestration 10
- **DOE labs, facilities and research programs** (384 of 418 questions with a concept): Particle and nuclear physics research 109; Materials and condensed matter research 97; Chemistry and catalysis research 107; Biology, genomics and bioenergy research 106; Earth, environment and climate research 28; Astrophysics and cosmology research 39; Fusion and plasma research 14; Supercomputing and quantum computing 38; Light sources, neutron sources and accelerators 79; The national labs and their history 3
- **Algebra** (456 of 519 questions with a concept): Linear equations and systems 43; Lines, slopes and intercepts 85; Quadratics 35; Polynomials and their roots 60; Factoring and simplifying expressions 56; Inequalities and absolute value 37; Functions, composition and inverses 162; Rational functions and asymptotes 25; Exponents and radicals 67; Word problems 12; Graph transformations and symmetry 69
- **Plane and solid geometry** (387 of 388 questions with a concept): Triangles and the Pythagorean theorem 102; Similarity and congruence 14; Circles, arcs and chords 137; Polygons and their angles 117; Area and perimeter 95; Volume and surface area of solids 101; Coordinate geometry 51; Transformations 18; Conic sections 18; Angles and parallel lines 83

### Energy cross-subjects

The discipline an Energy question really tests, set only when the evidence is clear (as at the 2025 Finals: "energy (chemistry)").

| Cross-subject | Questions | Share of Energy |
|---|---|---|
| Biology | 128 | 9.6% |
| Chemistry | 240 | 17.9% |
| Earth and Space | 52 | 3.9% |
| Math | 77 | 5.8% |
| Physics | 413 | 30.9% |
| not set | 428 | 32.0% |

### Evaluation

Hand-labelled stratified random samples (seeded, equal numbers per core subject), stored in `scripts/doe/topic-eval.json`. A question counts as correct when the tagger gives the labelled topic, or no topic when the label is "none"; an untagged question with a labelled topic counts as wrong. The fresh samples were drawn and labelled after the rules were written and are reported separately.

- **Main sample** (156 questions, 26 per core subject, seed 20261107): labelled by reading each question before any rule was written. The rules were developed on other, randomly chosen library questions; this sample was only used to measure them.
- **holdout-1** (60 questions, 10 per subject, seed 20261108, excluding the main sample): labelled blind. The tagger scored 43 of 60 (71.7%) on it; a last round of general fixes (short terms whose automatic plural matched other words, such as "doe" in "does"; missing vocabulary such as "piezoelectric") was prompted partly by its errors, so its score below is no longer a blind estimate.
- **holdout-2** (60 questions, seed 20261109, excluding both): drawn and labelled blind after the rules were frozen, then scored once. It is the fairest estimate for unseen questions.
- Samples are drawn per subject in library order with mulberry32(seed) and a partial Fisher-Yates shuffle. Many disagreements are boundary cases between neighbouring topics (is the optimum pH of pepsin biochemistry or physiology?), where a second labeller might side with the tagger.

| Sample | Questions | Correct | Accuracy | Biology | Chemistry | Earth and Space | Energy | Math | Physics |
|---|---|---|---|---|---|---|---|---|---|
| Main sample | 156 | 142 | 91.0% | 23/26 | 24/26 | 23/26 | 24/26 | 23/26 | 25/26 |
| Fresh sample "holdout-1" | 60 | 52 | 86.7% | 10/10 | 8/10 | 8/10 | 7/10 | 9/10 | 10/10 |
| Fresh sample "holdout-2" | 60 | 51 | 85.0% | 6/10 | 9/10 | 7/10 | 10/10 | 10/10 | 9/10 |

Energy cross-subject agreement on the labelled Energy questions: 35 of 46 (76.1%).

Disagreements (worth a look when editing the rules):

- main sample `doe-hs-03-r09-b24`: labelled Cells and membranes (`biology.cells-membranes`), tagged Microbiology and immunology (`biology.microbiology-immunology`) — Order the following 4 choices from the SMALLEST to the LARGEST, assuming average size for each: erythrocyte; m…
- main sample `doe-hs-06-r11-t13`: labelled Evolution and classification (`biology.evolution-classification`), tagged Microbiology and immunology (`biology.microbiology-immunology`) — Which of the following best exemplifies secondary endosymbiosis [en-doh-sim-bee-OH-sis]?
- main sample `doe-hs-09-r04-b19`: labelled Evolution and classification (`biology.evolution-classification`), tagged Organism diversity (`biology.organism-diversity`) — Identify all of the following three structures that are examples of convergent evolution: 1) Whale flippers an…
- main sample `doe-hs-09-r07-b04`: labelled Lab and descriptive chemistry (`chemistry.lab-descriptive`), tagged Nuclear chemistry (`chemistry.nuclear`) — Which of the following statements is NOT true regarding alkaline earth metals?
- main sample `doe-hs-15-r13-t15`: labelled Stoichiometry and solutions (`chemistry.stoichiometry-solutions`), tagged Lab and descriptive chemistry (`chemistry.lab-descriptive`) — What additional piece of information can be used in conjunction with an elemental analysis to determine the ch…
- main sample `doe-hs-04-r11-b12`: labelled Surface processes and hydrology (`earth_space.surface-hydrology`), tagged Minerals and rocks (`earth_space.minerals-rocks`) — Karst topography is generally formed in regions with which type of rock?
- main sample `doe-hs-04-r13-b23`: labelled Meteorology and climate (`earth_space.meteorology-climate`), tagged Plate tectonics and structure (`earth_space.tectonics-structure`) — The Deccan traps of 66 million years ago may have influenced Earth’s climate through the release of which sulf…
- main sample `doe-hs-09-r17-b09`: labelled Solar system (`earth_space.solar-system`), tagged Meteorology and climate (`earth_space.meteorology-climate`) — What is the dominant gas of the Martian atmosphere?
- main sample `doe-hs-05-r15-t08`: labelled none, tagged Nuclear fission and fusion (`energy.nuclear-energy`) — Plasmas are considered strongly coupled when the ratio of the average distance between the particles to the di…
- main sample `doe-hs-11-r04-t02`: labelled Energy conversion and efficiency (`energy.conversion-efficiency`), tagged Wind, hydro, geothermal and biomass (`energy.renewables`) — Which of the following does not perform a chemical reaction during operation?
- main sample `doe-hs-01-r13-t11`: labelled Plane and solid geometry (`math.geometry`), tagged Algebra (`math.algebra`) — Find the center of the circle given by the following equation: x² + y² + 4x + 16y + 3 = 0
- main sample `doe-hs-04-r06-b06`: labelled Algebra (`math.algebra`), tagged Mental arithmetic (`math.arithmetic`) — Sally plans to sell tickets for the school play. It costs $150 to print the tickets. If she sells the tickets …
- main sample `doe-hs-11-r01-b23`: labelled Sequences, series and logarithms (`math.sequences-logs`), tagged Mental arithmetic (`math.arithmetic`) — A task takes a single computer processor 10 days to complete. For this task, each successive processor added i…
- main sample `doe-hs-15-r05-t16`: labelled Magnetism and induction (`physics.magnetism-induction`), tagged Electrostatics and circuits (`physics.electrostatics-circuits`) — What SI derived unit is used to measure the property of a circuit element whose voltage drop is proportional t…
- fresh sample "holdout-1" `doe-hs-15-r09-b13`: labelled Bonding and geometry (`chemistry.bonding-geometry`), tagged Organic chemistry (`chemistry.organic`) — The following incomplete compound name is missing its oxidation state for cobalt: di-amine-ethylene-di-amine-c…
- fresh sample "holdout-1" `doe-hs-16-r08-b17`: labelled Equilibrium (`chemistry.equilibrium`), tagged Thermochemistry (`chemistry.thermochemistry`) — A certain reaction has a free energy change of negative 5 kilojoules per mole at 300 kelvins. To two significa…
- fresh sample "holdout-1" `doe-hs-10-r02-t16`: labelled Minerals and rocks (`earth_space.minerals-rocks`), tagged Surface processes and hydrology (`earth_space.surface-hydrology`) — Bauxite, the hydroxide ore of aluminum, is mined primarily from deposits in tropical areas. What process cause…
- fresh sample "holdout-1" `doe-hs-15-r17-t02`: labelled Observational astronomy (`earth_space.observational-astronomy`), tagged Galaxies and cosmology (`earth_space.galaxies-cosmology`) — Astronomers use the hydrogen 21-centimeter line to map regions of the galaxy and beyond. In what part of the e…
- fresh sample "holdout-1" `doe-hs-09-r11-t19`: labelled Energy conversion and efficiency (`energy.conversion-efficiency`), tagged Energy data and units (`energy.data-units`) — What is the change in internal energy, delta U, in joules, of a system that absorbs 4000 joules of heat and th…
- fresh sample "holdout-1" `doe-hs-11-r05-t14`: labelled Wind, hydro, geothermal and biomass (`energy.renewables`), tagged Fossil fuels (`energy.fossil-fuels`) — 97% of US gasoline sold today contains what percentage of ethanol?
- fresh sample "holdout-1" `doe-hs-11-r11-b01`: labelled DOE labs, facilities and research programs (`energy.doe-labs`), tagged none — The Daya [DIE-ah] Bay Collaboration is currently on the hunt for a hypothetical type of neutrino [new-TREE-no]…
- fresh sample "holdout-1" `doe-hs-06-r02-t10`: labelled Probability and combinatorics (`math.probability-combinatorics`), tagged Mental arithmetic (`math.arithmetic`) — Providing your answer to one decimal place, find the value of the following fraction: 63!/(62!3!) [the numerat…
- fresh sample "holdout-2" `doe-hs-01-r11-t09`: labelled Biochemistry and metabolism (`biology.biochemistry-metabolism`), tagged Animal physiology (`biology.animal-physiology`) — At which of the following pH levels will human pepsin be most active:
- fresh sample "holdout-2" `doe-hs-09-r02-b18`: labelled Biochemistry and metabolism (`biology.biochemistry-metabolism`), tagged Animal physiology (`biology.animal-physiology`) — Cholesterol and testosterone are examples of what type of lipid that contains four cycloalkane [sigh-kloh-al-c…
- fresh sample "holdout-2" `doe-hs-12-r03-t18`: labelled Evolution and classification (`biology.evolution-classification`), tagged Organism diversity (`biology.organism-diversity`) — Identify all of the following three Linnaean [lin-AY-in] classifications that apply to the leopard: 1) Carnivo…
- fresh sample "holdout-2" `doe-hs-17-r01-b01`: labelled Biochemistry and metabolism (`biology.biochemistry-metabolism`), tagged Plant biology (`biology.plant-biology`) — What is the most abundant protein in plant leaves?
- fresh sample "holdout-2" `doe-hs-04-r07-b05`: labelled Stoichiometry and solutions (`chemistry.stoichiometry-solutions`), tagged Organic chemistry (`chemistry.organic`) — For the complete combustion of butane, butane plus oxygen produces carbon dioxide and water vapor. What is the…
- fresh sample "holdout-2" `doe-hs-04-r17-b20`: labelled Oceanography (`earth_space.oceanography`), tagged none — What organisms are thought to be responsible for the nitrification process in the mesopelagic [meh-zoh-peh-LAH…
- fresh sample "holdout-2" `doe-hs-09-r09-b04`: labelled Minerals and rocks (`earth_space.minerals-rocks`), tagged Earth's interior (`earth_space.earth-interior`) — What are the two most abundant elements in the Earth’s crust?
- fresh sample "holdout-2" `doe-hs-12-r08-b19`: labelled Earth's interior (`earth_space.earth-interior`), tagged Minerals and rocks (`earth_space.minerals-rocks`) — Rank the following three materials in increasing order of speed of P-waves when traveling through them: 1) Ult…
- fresh sample "holdout-2" `doe-hs-17-r08-b12`: labelled Nuclear and particle physics (`physics.nuclear-particle`), tagged Relativity and quantum (`physics.relativity-quantum`) — Given that the rest mass of an electron is 0.5 mega-electron-volts, what is the minimal energy in mega-electro…

## Flags

| Flag | Questions | Meaning |
|---|---|---|
| text-corrected | 176 | math symbols lost in text extraction were restored by a reviewed correction (DOE_TEXT_FIXES in src/core/importers/doeErrata.ts) |
| possible-lost-formatting | 108 | an equation, special symbol or inline image may not have survived text extraction; check the PDF |
| answer-corrected | 81 | DOE's answer is wrong and was replaced (src/core/importers/doeKeys.ts; see the note on the question) |
| type-mismatch | 16 | printed type contradicts the layout (format follows the layout) |
| answer-doubtful | 15 | DOE's answer was kept, but no answer is clearly right (src/core/importers/doeKeys.ts; see the note on the question) |
| answer-outdated | 6 | DOE's answer was kept: it was right when printed and is not any more (src/core/importers/doeKeys.ts; see the note on the question) |
| choice-letters-fixed | 6 | option letters misprinted in the PDF (read as W, X, Y, Z in order) |
| erratum | 3 | a reviewed correction from src/core/importers/doeErrata.ts was applied (see the note on the question) |
| choices-reordered | 2 | options printed out of letter order; listed W, X, Y, Z with DOE's letters so the answer key still matches |
| mc-answer-mismatch | 1 | the answer text differs from the option it names |
| kind-inferred | 1 | TOSS-UP/BONUS marker missing |

## Downloads and failures

Last fetch: {"entries":258,"cached":258,"seeded":0,"downloaded":0,"failed":0,"skipped":0} in 1s; official page: HTTP 403 (the manifest from the previous successful run was kept).

Fetch runs (most recent last):
- 2026-11-07: 720s, downloaded 222, seeded 36, cached 0, failed 0
- 2026-11-07: 1s, downloaded 0, seeded 0, cached 258, failed 0

Manifest cross-check against the earlier link list: 258 listed, 258 in manifest, 0 missing, 0 extra, 0 label differences.

No download failures.

Every round PDF in the manifest was parsed.

Resources listed on the page but not parsed as rounds: Sample Energy Questions (HS-Sample-Questions_Sample-Set-3_Energy-Category.pdf).

## Notes

- **Labels and order.** Round labels are the link texts on the official page ("Round 1"); the header printed in the PDF is listed per round below (e.g. Set 2 rounds 12-15 are printed as "Double Elimination ~ Round 1-4", newer files as "ROUND 17A"). Set 13 holds 2019 rounds 1-6 and 15-17, Set 14 rounds 7-14; `order` is the position within the set.
- **Years.** Sets 10-17 use the known regional years (matching the file names and, for 10-11, the page). Sets 1-9 take the year from the page's table of contents ("Sample Questions Set 1 (from 2009)"); Set 3's footers ("2007 Regional Science Bowl") agree.
- **Superscripts and subscripts** are found from the text position and size in the PDF and written as Unicode when every character has a Unicode form (x², 10⁻⁷, CO₃²⁻, H₂O), otherwise as ^(...) / _(...) (a^(b²+b), NaOH_((aqueous))). Stacked fractions become a/b with parentheses where needed ((x−y)/(x+y), (x + 1)²/16).
- **Pronunciations** "(read as: ...)" from older sets are rewritten as "[...]" in stems, options and answers; `answerRaw` keeps the printed text.
- **Known gaps.** Equations drawn as images (Set 4/6 inline equations, a few answers) and layouts spread over several lines (stacked exponents, some fractions, limits, sums, matrices) cannot be recovered from text. Two other gaps are closed in `src/core/importers/pdfText.ts`: root signs drawn with lines are read, and the equation font of Set 8, whose characters map to unrelated scripts (Tamil, Telugu), is read back; the few characters it gives as U+FFFD are lost. Such questions carry `possible-lost-formatting` (and `image-not-extracted` / `answer-missing` where it applies), until a reviewed correction in `src/core/importers/doeErrata.ts` restores them: every Set 4/6 question with an inline image has been checked against its PDF. No question in these packets says a figure is shown or provided, so `visual` is never set.
- **Source errors kept visible.** Misprinted option letters, an answer letter that names a different option than the answer text, and a printed type that contradicts the layout are corrected only where the PDF itself is unambiguous, and always flagged.

## Spot checks

Questions compared by hand with `pdftotext` output of the PDF. Current parse shown for each.

- **doe-hs-01-r05-t12**: match (2009 format, EARTH SCIENCE, long options)
  - EARTH SCIENCE / multiple_choice: Which of the following is NOT true:
  - choices: W) Mount Everest is a volcanic mountain · X) shield volcanoes have surface slopes of only a few degrees · Y) the depression on the top of a typical composite volcano is known as a crater · Z) Mount Kilimanjaro is a stratovolcano
  - answer: MOUNT EVEREST IS A VOLCANIC MOUNTAIN [W]
- **doe-hs-01-r14-t03**: match
  - PHYSICS / short_answer: In the radioactive decay scheme of uranium, what is the final stable element produced?
  - answer: LEAD
- **doe-hs-01-r15-t05**: match (typo "intrtmix" is in the PDF)
  - EARTH SCIENCE / multiple_choice: A meromictic lake has layers of water that typically:
  - choices: W) intermix once a year · X) intermix each spring and autumn · Y) intrtmix only when the winds are favorable · Z) do not intermix
  - answer: DO NOT INTERMIX [Z]
- **doe-hs-02-r10-b02**: match after fix: space before the leading superscript in "the ¹H"
  - CHEMISTRY / multiple_choice: Which of the following protons will appear farthest downfield in the ¹H [Proton]-NMR spectrum?
  - choices: W) Alkane · X) Alkene · Y) Alkyne · Z) Aromatic
  - answer: AROMATIC [Z]
- **doe-hs-03-r04-t13**: match (GENERAL SCIENCE kept as a legacy subject)
  - GENERAL SCIENCE / multiple_choice: Which of the following is MOST closely related to the mosquito:
  - choices: W) fly · X) wasp · Y) human body louse · Z) dragonfly
  - answer: FLY [W]
- **doe-hs-03-r05-b21**: match (ASTRONOMY → earth_space)
  - ASTRONOMY / short_answer: What is the astronomical term for a planet’s orbital point that is closest to the Sun?
  - answer: PERIHELION
- **doe-hs-03-r05-t22**: match; C₆H₆ subscripts rendered
  - CHEMISTRY / short_answer: C₆H₆ is the molecular formula for what aromatic hydrocarbon?
  - answer: BENZENE
- **doe-hs-03-r14-t12**: match
  - EARTH SCIENCE / multiple_choice: Which of the following is the global wind system that most influences weather in the West Indies and Central America:
  - choices: W) northeast trade winds · X) prevailing westerlies · Y) southeast trade winds · Z) polar westerlies
  - answer: NORTHEAST TRADE WINDS [W]
- **doe-hs-04-r11-t01**: match
  - PHYSICS / multiple_choice: Which of the following is an example of antimatter?
  - choices: W) Electron · X) Photon · Y) Graviton · Z) Positron
  - answer: POSITRON [Z]
- **doe-hs-04-r12-t04**: match
  - MATH / multiple_choice: A student at your school conducts a survey about hair products. He determines the hair color of 50 of his classmates, and then randomly selects 5 redheads and 5…
  - choices: W) Simple random · X) Stratified random · Y) Cluster · Z) Systematic
  - answer: STRATIFIED RANDOM [X]; flags: answer-corrected
- **doe-hs-05-r10-b04**: match
  - PHYSICS / short_answer: A jogger is moving at a speed of 4 meters per second. When chased by a big dog, she accelerates at 1 meter per second squared for 4 seconds. How far has she tra…
  - answer: 24
- **doe-hs-05-r10-b24**: match (five wrapped stem lines)
  - ENERGY / short_answer: Two men tried to lift a 95-kilogram sack of grain to a storage room on the second floor using ropes. Just as the sack reached the second floor, the rope broke a…
  - answer: 4
- **doe-hs-06-r08-t11**: match; (x² + 2y³)²⁰ rendered with superscripts
  - MATH / short_answer: How many terms does the binomial expansion of (x² + 2y³)²⁰ [open parenthesis x squared plus 2 y cubed close parenthesis to the power of 20] contain?
  - answer: 21
- **doe-hs-07-r10-b17**: match
  - PHYSICS / short_answer: A projectile is launched with a speed of 10 meters per second from the top of a 30 meter tall cliff at an angle of 30° above the horizontal. Assuming that g is …
  - answer: 3
- **doe-hs-07-r15-b04**: match
  - PHYSICS / short_answer: What famous nuclear reaction bypasses the "mass 8 gap" in stellar burning and proceeds mainly through the Hoyle state in carbon-12?
  - answer: TRIPLE-ALPHA PROCESS
- **doe-hs-08-r02-b01**: match; bracket pronunciation kept in the stem
  - CHEMISTRY / short_answer: On a phase diagram, what is the name for the one point in phase space where gas, liquid, and solid phases all coexist in equilibrium [ee-kwuh-LIB-ree-uhm]?
  - answer: TRIPLE POINT
- **doe-hs-08-r09-b11**: match
  - BIOLOGY / short_answer: What is the term for a fluid-filled cavity formed within the mesoderm in triploblastic animals?
  - answer: COELOM; accept: TRUE COELOM; flags: answer-corrected
- **doe-hs-09-r01-t03**: match; "Answer:" in mixed case, ALSO ACCEPT split on OR
  - Math / short_answer: Where is the derivative of the function f(x) = 2x² + 5x – 3 equal to zero?
  - answer: AT x = -5/4; accept: x = -1.25 \| -1¼
- **doe-hs-09-r03-b05**: match
  - Earth and Space / multiple_choice: Which of the following surfaces has the lowest albedo?
  - choices: W) Ice · X) Desert Sand · Y) Ocean · Z) Tundra
  - answer: OCEAN [Y]
- **doe-hs-09-r05-b19**: match
  - Chemistry / short_answer: Given that the enthalpy of formation of liquid water is -290 kilojoules per mole, that of gaseous carbon dioxide is -390 kilojoules per mole, and that of gaseou…
  - answer: -895
- **doe-hs-10-r02-t21**: match; ACCEPT split on commas
  - Physics / short_answer: A Carnot engine operates between a hot temperature of 527 degrees Celsius and a cold temperature of 127 degrees Celsius. What is its efficiency?
  - answer: 50%; accept: 0.5 \| 1/2
- **doe-hs-10-r02-t22**: match
  - Biology / short_answer: Identify all of the following three statements that are true regarding lysosomes: 1) Lysosomal enzymes are active at acidic pH; 2) Lysosomes are implicated in i…
  - answer: 1, 2 AND 3
- **doe-hs-10-r02-t23**: match
  - Earth and Space / short_answer: What geologic eon extends from around 542 million years ago through the present day?
  - answer: PHANEROZOIC
- **doe-hs-10-r09-b11**: match
  - Biology / multiple_choice: Which of the following molecules is most similar in structure to vitamin A?
  - choices: W) Beta carotene · X) Tocopherol [toh-KOF-ur-all] · Y) Dopamine · Z) Estradiol [es-trah-DYE-awl]
  - answer: BETA CAROTENE [W]
- **doe-hs-10-r11-b10**: match
  - Biology / short_answer: The white matter in the spinal cord appears white because the neurons are covered with what substance?
  - answer: MYELIN; accept: MYELIN SHEATH
- **doe-hs-11-r17-t19**: match
  - Earth and Space / short_answer: Unlike reflectors, refracting telescopes may require an additional lens to correct for what optical disturbance?
  - answer: CHROMATIC ABERRATION
- **doe-hs-12-r01-b16**: match
  - Biology / short_answer: Identify all of the following three organisms that are deuterostomes [DOO-tur-ah-stomes]: 1) Jellyfish; 2) Humans; 3) Sea cucumbers.
  - answer: 2 AND 3
- **doe-hs-12-r15-b04**: match
  - Math / short_answer: Teams A and B meet in a best-of-three series. If Team A wins any given game with probability 3/5, what is the probability that Team A wins the series?
  - answer: 81/125; accept: 0.648 \| 64.8%
- **doe-hs-14-r07-b01**: match
  - Energy / multiple_choice: Argonne National Lab researchers are using X-rays from the Advanced Photon Source to study the self-healing properties of nanoparticles. Which of the following …
  - choices: W) Atomic force microscopy · X) Coherent diffraction imaging · Y) Convergent beam electron diffraction · Z) Focused ion beam microscopy
  - answer: COHERENT DIFFRACTION IMAGING [X]
- **doe-hs-15-r09-t13**: match
  - Chemistry / short_answer: What is the name for a saturated straight-chain alkane that contains six carbon atoms?
  - answer: HEXANE; accept: N-HEXANE \| NORMAL-HEXANE
- **doe-hs-16-r03-t05**: match (2021 narrow layout, five wrapped lines)
  - Energy / multiple_choice: Ames Lab researchers are studying quantum phase transitions in materials where the magnetic moments of each molecule point in the opposite direction as each of …
  - choices: W) Para-magnetism · X) Dia-magnetism · Y) Anti-ferro-magnetism · Z) Ferro-magnetism
  - answer: ANTI-FERRO-MAGNETISM [Y]
- **doe-hs-17-r05-b15**: match (2022 em dash format)
  - Biology / multiple_choice: Which of the following plants is most distantly-related to the tomato?
  - choices: W) Potato · X) Apple · Y) Corn · Z) Mustard
  - answer: CORN [Y]
- **doe-hs-01-r05-b01**: match; CrO₄²⁻ (pdftotext splits it over three lines)
  - CHEMISTRY / short_answer: What is the oxidation number of chromium in the chromate ion, or CrO₄²⁻?
  - answer: 6; accept: +6; reject: –6
- **doe-hs-03-r15-b04**: θ restored after fix (sheared italic glyphs were dropped); the stacked fraction is lost, flagged
  - MATH / short_answer: Simplify the following trigonometric expression completely: (sec θ − cos θ)/(tan θ)
  - answer: sin θ; flags: text-corrected
- **doe-hs-02-r01-b09**: inline stacked fraction read as (x−y)/(x+y) = 2/3
  - MATH / short_answer: Find the ratio of x to y if: (x−y)/(x+y) = 2/3 [the fraction with numerator x minus y and denominator x plus y equals two thirds].
  - answer: 5 TO 1; accept: 5; flags: possible-lost-formatting
- **doe-hs-03-r17-t18**: display fractions read as (x + 1)²/16 + (y − 2)²/9 = 1 ("!" minus glyph repaired)
  - MATH / short_answer: Give the center point and the vertices of the horizontal axis and vertical axis of the ellipse for the following equation: (x + 1)²/16 + (y − 2)²/9 = 1
  - answer: CENTER = (–1, 2); HORIZONTAL = (–5, 2) AND (3, 2); VERTICAL = (–1, –1) AND (–1, 5); flags: possible-lost-formatting
- **doe-hs-03-r17-b18**: display fraction (ln x)/x; answer (1 − ln x)/x²
  - MATH / short_answer: Differentiate and simplify the following with respect to x: y = (ln x)/x [natural log of x divided by x]
  - answer: (1 − ln x)/x²; accept: [-(lnx) +1]/x²; flags: possible-lost-formatting
- **doe-hs-07-r16-b02**: exponents of consecutive option lines kept apart: 10⁻⁷, 10⁻⁵
  - PHYSICS / multiple_choice: Which of the following best estimates the momentum carried by an electromagnetic wave with energy of 30 joules?
  - choices: W) 10⁻⁷ · X) 10⁻⁵ · Y) 3 x 10⁻⁷ · Z) 9 x 10⁻⁵
  - answer: 10⁻⁷ [W]
- **doe-hs-07-r14-t01**: PDF misprints option letters (W, X, W, Z); read in order
  - EARTH AND SPACE / multiple_choice: Isotelus rex [i-SOH-te-luhs REKS] was discovered in 1998 and is the largest found fossil of what organism?
  - choices: W) Dinosaur · X) Whale · Y) Fish · Z) Trilobite
  - answer: TRILOBITE [Z]; flags: choice-letters-fixed
- **doe-hs-01-r05-t20**: PDF answer "W) MERCURY-OXIDE CELLS" names option X; letter corrected and flagged
  - GENERAL SCIENCE / multiple_choice: Which of the following is an all but obsolete battery technology stopped by government regulations in this country because of toxicity issues:
  - choices: W) nickel-cadmium cells · X) mercury-oxide cells · Y) zinc-air cells · Z) aluminum-air cells
  - answer: MERCURY-OXIDE CELLS [X]; flags: erratum
- **doe-hs-15-r02-t21**: PDF leaves subscript formatting on after H₂; ACCEPT parsed as H₂ | DIHYDROGEN
  - Earth & Space / short_answer: What gas composes the majority of Saturn’s atmosphere?
  - answer: HYDROGEN; accept: H₂ \| DIHYDROGEN
- **doe-hs-17-r09-b18**: moderator closing script after the last answer is not part of the answer
  - Earth and Space / multiple_choice: A comet passes between Earth and the Sun at its perihelion [peh-ree-HEEL-yun]. In what direction is its ion tail pointing?
  - choices: W) Toward Earth · X) Toward the Sun · Y) In the direction of its origin · Z) In the direction of travel
  - answer: TOWARD EARTH [W]
- **doe-hs-04-r02-t02**: answer is an image in the PDF: answer-missing + image-not-extracted
  - MATH / short_answer: Given a standard deck of 52 cards, what is the probability, expressed as a fraction in lowest terms, that the first card dealt is a heart?
  - answer: 1/4; flags: text-corrected

## Rounds

### doe-hs-01 (2009)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-1_round1.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 2 | ROUND 2 | Sample-Set-1_round2.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 3 | ROUND 3 | Sample-Set-1_round3.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 4 | ROUND 4 | Sample-Set-1_round4.pdf | 13 | 25/25 | 25/25 | 3 | 1 stray line(s) |
| Round 5 | ROUND 5 | Sample-Set-1_round5.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 6 | ROUND 6 | Sample-Set-1_round6.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 7 | ROUND 7 | Sample-Set-1_round7.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 8 | ROUND 8 | Sample-Set-1_round8.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 9 | ROUND 9 | Sample-Set-1_round9.pdf | 13 | 25/25 | 25/25 | 1 | 1 stray line(s) |
| Round 10 | ROUND 10 | Sample-Set-1_round10.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 11 | ROUND 11 | Sample-Set-1_round11.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 12 | ROUND 12 | Sample-Set-1_round12.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 13 | ROUND 13 | Sample-Set-1_round13.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 14 | ROUND 14 | Sample-Set-1_round14.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 15 | ROUND 15 | Sample-Set-1_round15.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 16 | ROUND 16 | Sample-Set-1_round16.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 17 | ROUND 17 | Sample-Set-1_round17.pdf | 13 | 25/25 | 25/25 | 5 |  |

### doe-hs-02 (2012)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND ROBIN ~ ROUND 1 | Sample-Set-2_round1.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 2 | ROUND ROBIN ~ ROUND 2 | Sample-Set-2_round2.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND ROBIN ~ ROUND 3 | Sample-Set-2_round3.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 4 | ROUND ROBIN ~ ROUND 4 | Sample-Set-2_round4.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 5 | ROUND ROBIN ~ ROUND 5 | Sample-Set-2_round5.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 6 | ROUND ROBIN ~ ROUND 6 | Sample-Set-2_round6.pdf | 13 | 25/25 | 25/25 | 4 | 1 stray line(s) |
| Round 7 | ROUND ROBIN ~ ROUND 7 | Sample-Set-2_round7.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 8 | ROUND ROBIN ~ ROUND 8 | Sample-Set-2_round8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND ROBIN ~ ROUND 9 | Sample-Set-2_round9.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 10 | ROUND ROBIN ~ ROUND 10 | Sample-Set-2_round10.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 11 | ROUND ROBIN ~ ROUND 11 | Sample-Set-2_round11.pdf | 13 | 25/25 | 25/25 | 2 | 1 stray line(s) |
| Round 12 | DOUBLE ELIMINATION ~ ROUND 1 | Sample-Set-2_round12.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 13 | DOUBLE ELIMINATION ~ ROUND 2 | Sample-Set-2_round13.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 14 | DOUBLE ELIMINATION ~ ROUND 3 | Sample-Set-2_round14.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Round 15 | DOUBLE ELIMINATION ~ ROUND 4 | Sample-Set-2_round15.pdf | 13 | 25/25 | 25/25 | 4 |  |

### doe-hs-03 (2007)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-3_Round-1C.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 2 | ROUND 2 | Sample-Set-3_Round-2C.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 3 | ROUND 3 | Sample-Set-3_Round-3C.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 4 | ROUND 4 | Sample-Set-3_Round-4C.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 5 | ROUND 5 | Sample-Set-3_Round-5C.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 6 | ROUND 6 | Sample-Set-3_Round-6C.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 7 | ROUND 7 | Sample-Set-3_Round-7C.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 8 | ROUND 8 | Sample-Set-3_Round-8C.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-3_Round-9C.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 10 | ROUND 10 | Sample-Set-3_Round-10C.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 11 | ROUND 11 | Sample-Set-3_Round-11C.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 12 | ROUND 12 | Sample-Set-3_Round-12C.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 13 | ROUND 13 | Sample-Set-3_Round-13C.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 14 | ROUND 14 | Sample-Set-3_Round-14C.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 15 | ROUND 15 | Sample-Set-3_Round-15C.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 16 | ROUND 16 | Sample-Set-3_Round-16C.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 17 | ROUND 17 | Sample-Set-3_Round-17C.pdf | 13 | 25/25 | 25/25 | 7 |  |

### doe-hs-04 (2011)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-4_Round1.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 2 | ROUND 2 | Sample-Set-4_Round2.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND 3 | Sample-Set-4_Round3.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 4 | ROUND 4 | Sample-Set-4_Round4.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 5 | ROUND 5 | Sample-Set-4_Round5.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 6 | ROUND 6 | Sample-Set-4_Round6.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 7 | ROUND 7 | Sample-Set-4_Round7.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 8 | ROUND 8 | Sample-Set-4_Round8.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 9 | ROUND 9 | Sample-Set-4_Round9.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Round 10 | ROUND 10 | Sample-Set-4_Round10.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Round 11 | ROUND 11 | Sample-Set-4_Round11.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 12 | ROUND 12 | Sample-Set-4_Round12.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 13 | ROUND 13 | Sample-Set-4_Round13.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 14 | ROUND 14 | Sample-Set-4_Round14.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 15 | ROUND 15 | Sample-Set-4_Round15.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 16 | ROUND 16 | Sample-Set-4_Round16.pdf | 14 | 25/25 | 25/25 | 4 |  |
| Round 17 | ROUND 17 | Sample-Set-4_Round17.pdf | 13 | 25/25 | 25/25 | 5 |  |

### doe-hs-05 (2011)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-5_Round1.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 2 | ROUND 2 | Sample-Set-5_Round2.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 3 | ROUND 3 | Sample-Set-5_Round3.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 4 | ROUND 4 | Sample-Set-5_Round4.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 5 | ROUND 5 | Sample-Set-5_Round5.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 6 | ROUND 6 | Sample-Set-5_Round6.pdf | 13 | 25/25 | 25/25 | 5 | 2 stray line(s) |
| Round 7 | ROUND 7 | Sample-Set-5_Round7.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 8 | ROUND 8 | Sample-Set-5_Round8.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 9 | ROUND 9 | Sample-Set-5_Round9.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 10 | ROUND 10 | Sample-Set-5_Round10.pdf | 13 | 25/25 | 25/25 | 4 | 1 stray line(s) |
| Round 11 | ROUND 11 | Sample-Set-5_Round11.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 12 | ROUND 12 | Sample-Set-5_Round12.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 13 | ROUND 13 | Sample-Set-5_Round13.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 14 | ROUND 14 | Sample-Set-5_Round14.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 15 | ROUND 15 | Sample-Set-5_Round15.pdf | 13 | 25/25 | 25/25 | 2 |  |

### doe-hs-06 (2012)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-6_Sample6_ROUND1.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 2 | ROUND 2 | Sample-Set-6_Sample6_ROUND2.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 3 | ROUND 3 | Sample-Set-6_Sample6_ROUND3.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 4 | ROUND 4 | Sample-Set-6_Sample6_ROUND4.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 5 | ROUND 5 | Sample-Set-6_Sample6_ROUND5.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 6 | ROUND 6 | Sample-Set-6_Sample6_ROUND6.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 7 | ROUND 7 | Sample-Set-6_Sample6_ROUND7.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 8 | ROUND 8 | Sample-Set-6_Sample6_ROUND8.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 9 | ROUND 9 | Sample-Set-6_Sample6_ROUND9.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 10 | ROUND 10 | Sample-Set-6_Sample6_ROUND10.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 11 | ROUND 11 | Sample-Set-6_Sample6_ROUND11.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 12 | ROUND 12 | Sample-Set-6_Sample6_ROUND12.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 13 | ROUND 13 | Sample-Set-6_Sample6_ROUND13.pdf | 13 | 25/25 | 25/25 | 6 |  |
| Round 14 | ROUND 14 | Sample-Set-6_Sample6_ROUND14.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 15 | ROUND 15 | Sample-Set-6_Sample6_ROUND15.pdf | 14 | 25/25 | 25/25 | 4 |  |

### doe-hs-07 (2013)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-7_ROUND-1.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 2 | ROUND 2 | Sample-Set-7_ROUND-2.pdf | 13 | 25/25 | 25/25 | 3 | 1 stray line(s) |
| Round 3 | ROUND 3 | Sample-Set-7_ROUND-3.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 4 | ROUND 4 | Sample-Set-7_ROUND-4.pdf | 13 | 25/25 | 25/25 | 1 |  |
| Round 5 | ROUND 5 | Sample-Set-7_ROUND-5.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 6 | ROUND 6 | Sample-Set-7_ROUND-6.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 7 | ROUND 7 | Sample-Set-7_ROUND-7.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 8 | ROUND 8 | Sample-Set-7_ROUND-8.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 9 | ROUND 9 | Sample-Set-7_ROUND-9.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 10 | ROUND 10 | Sample-Set-7_ROUND-10.pdf | 13 | 25/25 | 25/25 | 5 |  |
| Round 11 | ROUND 11 | Sample-Set-7_ROUND-11.pdf | 13 | 25/25 | 25/25 | 3 |  |
| Round 12 | ROUND 12 | Sample-Set-7_ROUND-12.pdf | 13 | 25/25 | 25/25 | 0 |  |
| Round 13 | ROUND 13 | Sample-Set-7_ROUND-13.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 14 | ROUND 14 | Sample-Set-7_ROUND-14.pdf | 13 | 25/25 | 25/25 | 7 |  |
| Round 15 | ROUND 15 | Sample-Set-7_ROUND-15.pdf | 13 | 25/25 | 25/25 | 4 |  |
| Round 16 | ROUND 16 | Sample-Set-7_ROUND-16.pdf | 13 | 25/25 | 25/25 | 2 |  |
| Round 17 | ROUND 17 | Sample-Set-7_ROUND-17.pdf | 13 | 25/25 | 25/25 | 4 |  |

### doe-hs-08 (2014)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1A | Sample-Set-8_Round-1-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 2 | ROUND 2A | Sample-Set-8_Round-2-A.pdf | 12 | 23/23 | 23/23 | 3 |  |
| Round 3 | ROUND 3A | Sample-Set-8_Round-3-A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-Set-8_Round-4-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 5 | ROUND 5A | Sample-Set-8_Round-5-A.pdf | 12 | 23/23 | 23/23 | 4 |  |
| Round 6 | ROUND 6A | Sample-Set-8_Round-6-A.pdf | 12 | 23/23 | 23/23 | 3 |  |
| Round 7 | ROUND 7A | Sample-Set-8_Round-7-A.pdf | 12 | 23/23 | 23/23 | 4 |  |
| Round 8 | ROUND 8A | Sample-Set-8_Round-8-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 9 | ROUND 9A | Sample-Set-8_Round-9-A.pdf | 12 | 23/23 | 23/23 | 3 |  |
| Round 10 | ROUND 10A | Sample-Set-8_Round-10-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 11 | ROUND 11A | Sample-Set-8_Round-11-A.pdf | 12 | 23/23 | 23/23 | 3 |  |
| Round 12 | ROUND 12A | Sample-Set-8_Round-12-A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 13 | ROUND 13A | Sample-Set-8_Round-13-A.pdf | 12 | 23/23 | 23/23 | 4 |  |
| Round 14 | ROUND 14A | Sample-Set-8_Round-14-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 15 | ROUND 15A | Sample-Set-8_Round-15-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 16 | ROUND 16A | Sample-Set-8_Round-16-A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 17 | ROUND 17A | Sample-Set-8_Round-17-A.pdf | 12 | 23/23 | 23/23 | 2 |  |

### doe-hs-09 (2015)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-9_RegionalHS_1.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND 2A | Sample-Set-9_RegionalHS_2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND 3A | Sample-Set-9_RegionalHS_3A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-Set-9_RegionalHS_4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-Set-9_RegionalHS_5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-Set-9_RegionalHS_6A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 7 | ROUND 7A | Sample-Set-9_RegionalHS_7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-9_RegionalHS_8A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND 9A | Sample-Set-9_RegionalHS_9A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND 10A | Sample-Set-9_RegionalHS_10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-Set-9_RegionalHS_11A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | ROUND 12A | Sample-Set-9_RegionalHS_12A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND 13A | Sample-Set-9_RegionalHS_13A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 14 | ROUND 14A | Sample-Set-9_RegionalHS_14A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND 15A | Sample-Set-9_RegionalHS_15A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 16 | ROUND 16A | Sample-Set-9_RegionalHS_16A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | ROUND 17A | Sample-Set-9_RegionalHS_17A.pdf | 12 | 23/23 | 23/23 | 2 |  |

### doe-hs-10 (2016)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-10_1A_HS_Reg_2016.pdf | 13 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND 2 | Sample-Set-10_2A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND 3A | Sample-Set-10_3A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-Set-10_4A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-Set-10_5A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-Set-10_6A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND 7A | Sample-Set-10_7A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-10_8A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND 9A | Sample-Set-10_9A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND 10A | Sample-Set-10_10A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-Set-10_11A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | ROUND 12A | Sample-Set-10_12A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND 13A | Sample-Set-10_13A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | ROUND 14A | Sample-Set-10_14A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND 15A | Sample-Set-10_15A_HS_Reg_2016.pdf | 13 | 23/23 | 23/23 | 0 |  |
| Round 16 | ROUND 16A | Sample-Set-10_16A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | ROUND 17A | Sample-Set-10_17A_HS_Reg_2016.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-hs-11 (2017)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND 1 | Sample-Set-11_HS_1.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND 2 | Sample-Set-11_HS_2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND 3A | Sample-Set-11_HS_3A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND 4A | Sample-Set-11_HS_4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND 5A | Sample-Set-11_HS_5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | ROUND 6A | Sample-Set-11_HS_6A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND 7A | Sample-Set-11_HS_7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | ROUND 8A | Sample-Set-11_HS_8A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND 9A | Sample-Set-11_HS_9A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND 10A | Sample-Set-11_HS_10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND 11A | Sample-Set-11_HS_11A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 12 | ROUND 12A | Sample-Set-11_HS_12A.pdf | 12 | 23/23 | 23/23 | 3 |  |
| Round 13 | ROUND 13A | Sample-Set-11_HS_13A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | ROUND 14A | Sample-Set-11_HS_14A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND 15A | Sample-Set-11_HS_15A.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 16 | ROUND 16A | Sample-Set-11_HS_16A.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 17 | ROUND 17A | Sample-Set-11_HS_17A.pdf | 12 | 23/23 | 23/23 | 1 |  |

### doe-hs-12 (2018)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | HIGH SCHOOL - ROUND 1A | Sample-Set-12_2018-HSRound-1.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | HIGH SCHOOL - ROUND 2A | Sample-Set-12_2018-HSRound-2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | HIGH SCHOOL - ROUND 3A | Sample-Set-12_2018-HSRound-3.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 4 | HIGH SCHOOL - ROUND 4A | Sample-Set-12_2018-HSRound-4.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 5 | HIGH SCHOOL - ROUND 5A | Sample-Set-12_2018-HSRound-5.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | HIGH SCHOOL - ROUND 6A | Sample-Set-12_2018-HSRound-6.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | HIGH SCHOOL - ROUND 7A | Sample-Set-12_2018-HSRound-7.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 8 | HIGH SCHOOL - ROUND 8A | Sample-Set-12_2018-HSRound-8.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | HIGH SCHOOL - ROUND 9A | Sample-Set-12_2018-HSRound-9.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 10 | HIGH SCHOOL - ROUND 10A | Sample-Set-12_2018-HSRound-10.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 11 | HIGH SCHOOL - ROUND 11A | Sample-Set-12_2018-HSRound-11.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | HIGH SCHOOL - ROUND 12A | Sample-Set-12_2018-HSRound-12.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | HIGH SCHOOL - ROUND 13A | Sample-Set-12_2018-HSRound-13.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 14 | HIGH SCHOOL - ROUND 14A | Sample-Set-12_2018-HSRound-14.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 15 | HIGH SCHOOL - ROUND 15A | Sample-Set-12_2018-HSRound-15.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | HIGH SCHOOL - ROUND 16A | Sample-Set-12_2018-HSRound-16.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | HIGH SCHOOL - ROUND 17A | Sample-Set-12_2018-HSRound-17.pdf | 12 | 23/23 | 23/23 | 1 |  |

### doe-hs-13 (2019)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | HIGH SCHOOL - ROUND 1 | Sample-Set-13_2019-NSB-HSR-Round-1A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | HIGH SCHOOL - ROUND 2 | Sample-Set-13_2019-NSB-HSR-Round-2A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | HIGH SCHOOL - ROUND 3A | Sample-Set-13_2019-NSB-HSR-Round-3A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | HIGH SCHOOL - ROUND 4A | Sample-Set-13_2019-NSB-HSR-Round-4A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | HIGH SCHOOL - ROUND 5A | Sample-Set-13_2019-NSB-HSR-Round-5A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 6 | HIGH SCHOOL - ROUND 6A | Sample-Set-13_2019-NSB-HSR-Round-6A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | HIGH SCHOOL - ROUND 15A | Sample-Set-13_2019-NSB-HSR-Round-15A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | HIGH SCHOOL - ROUND 16A | Sample-Set-13_2019-NSB-HSR-Round-16A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | HIGH SCHOOL - ROUND 17A | Sample-Set-13_2019-NSB-HSR-Round-17A.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-hs-14 (2019)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 7 | HIGH SCHOOL - ROUND 7A | Sample-Set-14_2019-NSB-HSR-Round-7A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 8 | HIGH SCHOOL - ROUND 8A | Sample-Set-14_2019-NSB-HSR-Round-8A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | HIGH SCHOOL - ROUND 9A | Sample-Set-14_2019-NSB-HSR-Round-9A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | HIGH SCHOOL - ROUND 10A | Sample-Set-14_2019-NSB-HSR-Round-10A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | HIGH SCHOOL - ROUND 11A | Sample-Set-14_2019-NSB-HSR-Round-11A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 12 | HIGH SCHOOL - ROUND 12A | Sample-Set-14_2019-NSB-HSR-Round-12A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | HIGH SCHOOL - ROUND 13A | Sample-Set-14_2019-NSB-HSR-Round-13A.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | HIGH SCHOOL - ROUND 14A | Sample-Set-14_2019-NSB-HSR-Round-14A.pdf | 12 | 23/23 | 23/23 | 2 |  |

### doe-hs-15 (2020)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | ROUND ROBIN – ROUND 1 | Sample-Set-15_2020-HS-Rd1.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 2 | ROUND ROBIN – ROUND 2 | Sample-Set-15_2020-HS-Rd2.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 3 | ROUND ROBIN – ROUND 3 | Sample-Set-15_2020-HS-Rd3.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 4 | ROUND ROBIN – ROUND 4 | Sample-Set-15_2020-HS-Rd4.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 5 | ROUND ROBIN – ROUND 5 | Sample-Set-15_2020-HS-Rd5.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 6 | ROUND ROBIN – ROUND 6 | Sample-Set-15_2020-HS-Rd6.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 7 | ROUND ROBIN – ROUND 7 | Sample-Set-15_2020-HS-Rd7.pdf | 12 | 23/23 | 23/23 | 1 |  |
| Round 8 | ROUND ROBIN – ROUND 8 | Sample-Set-15_2020-HS-Rd8.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 9 | ROUND ROBIN – ROUND 9 | Sample-Set-15_2020-HS-Rd9.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 10 | ROUND ROBIN – ROUND 10 | Sample-Set-15_2020-HS-Rd10.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 11 | ROUND ROBIN – ROUND 11 | Sample-Set-15_2020-HS-Rd11.pdf | 12 | 23/23 | 23/23 | 2 |  |
| Round 12 | ROUND ROBIN – ROUND 12 | Sample-Set-15_2020-HS-Rd12.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 13 | ROUND ROBIN – ROUND 13 | Sample-Set-15_2020-HS-Rd13.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 14 | ROUND ROBIN – ROUND 14 | Sample-Set-15_2020-HS-Rd14.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 15 | ROUND ROBIN – ROUND 15 | Sample-Set-15_2020-HS-Rd15.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 16 | ROUND ROBIN – ROUND 16 | Sample-Set-15_2020-HS-Rd16.pdf | 12 | 23/23 | 23/23 | 0 |  |
| Round 17 | ROUND ROBIN – ROUND 17 | Sample-Set-15_2020-HS-Rd17.pdf | 12 | 23/23 | 23/23 | 0 |  |

### doe-hs-16 (2021)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 | Set 1 | Sample-Set-16_Set-1-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 2 | Set 2 | Sample-Set-16_Set-2-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 3 | Set 3 | Sample-Set-16_Set-3-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 4 | Set 4 | Sample-Set-16_Set-4-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 5 | Set 5 | Sample-Set-16_Set-5-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 6 | Set 6 | Sample-Set-16_Set-6-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 7 | Set 7 | Sample-Set-16_Set-7-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 8 | Set 8 | Sample-Set-16_Set-8-HS-2021.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 9 | Set 9 | Sample-Set-16_Set-9-HS-2021.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 10 | Set 10 | Sample-Set-16_Set-10-HS-2021.pdf | 18 | 18/18 | 18/18 | 1 |  |

### doe-hs-17 (2022)

| Round | Printed header | File | Pages | Toss-ups | Bonuses | Flagged | Note |
|---|---|---|---|---|---|---|---|
| Round 1 |  | Sample-Set-17_2022-HS-1.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 2 |  | Sample-Set-17_2022-HS-2.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 3 |  | Sample-Set-17_2022-HS-3.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 4 |  | Sample-Set-17_2022-HS-4.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 5 |  | Sample-Set-17_2022-HS-5.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 6 |  | Sample-Set-17_2022-HS-6.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 7 |  | Sample-Set-17_2022-HS-7.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 8 |  | Sample-Set-17_2022-HS-8.pdf | 18 | 18/18 | 18/18 | 1 |  |
| Round 9 |  | Sample-Set-17_2022-HS-9.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 10 |  | Sample-Set-17_2022-HS-10.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 11 |  | Sample-Set-17_2022-HS-11.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 12 |  | Sample-Set-17_2022-HS-12.pdf | 18 | 18/18 | 18/18 | 0 |  |
| Round 13 |  | Sample-Set-17_2022-HS-13.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 14 |  | Sample-Set-17_2022-HS-14.pdf | 18 | 18/18 | 18/18 | 0 | 5 stray line(s) |
| Round 15 |  | Sample-Set-17_2022-HS-15.pdf | 18 | 18/18 | 18/18 | 0 |  |

## Warnings

Every warning raised while parsing, by round. Question flags are listed with the question id and the PDF page.

**doe-hs-01 Round 1** (Sample-Set-1_round1.pdf)

- doe-hs-01-r01-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 3** (Sample-Set-1_round3.pdf)

- doe-hs-01-r03-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r03-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 4** (Sample-Set-1_round4.pdf)

- doe-hs-01-r04-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r04-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r04-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction
-  (p. 6) `stray-line`: text outside any question: "1 2"

**doe-hs-01 Round 5** (Sample-Set-1_round5.pdf)

- doe-hs-01-r05-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r05-t20 (p. 10) `answer-letter-corrected`: toss-up 20: answer "W) MERCURY-OXIDE CELLS" names option X; letter corrected to match the text
- doe-hs-01-r05-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 6** (Sample-Set-1_round6.pdf)

- doe-hs-01-r06-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r06-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 7** (Sample-Set-1_round7.pdf)

- doe-hs-01-r07-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r07-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 9** (Sample-Set-1_round9.pdf)

- doe-hs-01-r09-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
-  (p. 2) `stray-line`: text outside any question: "x"

**doe-hs-01 Round 10** (Sample-Set-1_round10.pdf)

- doe-hs-01-r10-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r10-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r10-t19 (p. 10) `answer-letter-corrected`: toss-up 19: answer "W) WINDS" names option Z; letter corrected to match the text

**doe-hs-01 Round 11** (Sample-Set-1_round11.pdf)

- doe-hs-01-r11-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r11-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r11-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 12** (Sample-Set-1_round12.pdf)

- doe-hs-01-r12-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 13** (Sample-Set-1_round13.pdf)

- doe-hs-01-r13-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r13-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 14** (Sample-Set-1_round14.pdf)

- doe-hs-01-r14-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r14-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 15** (Sample-Set-1_round15.pdf)

- doe-hs-01-r15-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r15-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 16** (Sample-Set-1_round16.pdf)

- doe-hs-01-r16-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-01-r16-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-01-r16-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction

**doe-hs-01 Round 17** (Sample-Set-1_round17.pdf)

- doe-hs-01-r17-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-01-r17-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-01-r17-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 1** (Sample-Set-2_round1.pdf)

- doe-hs-02-r01-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 2** (Sample-Set-2_round2.pdf)

- doe-hs-02-r02-b17 (p. 9) `possible-lost-formatting`: bonus 17: equation or symbol layout may not have survived text extraction
- doe-hs-02-r02-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 3** (Sample-Set-2_round3.pdf)

- doe-hs-02-r03-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction
- doe-hs-02-r03-t19 (p. 10) `possible-lost-formatting`: toss-up 19: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 4** (Sample-Set-2_round4.pdf)

- doe-hs-02-r04-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 5** (Sample-Set-2_round5.pdf)

- doe-hs-02-r05-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-hs-02-r05-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 6** (Sample-Set-2_round6.pdf)

- doe-hs-02-r06-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-02-r06-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-02-r06-t17 (p. 9) `possible-lost-formatting`: toss-up 17: equation or symbol layout may not have survived text extraction
- doe-hs-02-r06-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction
-  (p. 12) `stray-line`: text outside any question: "π"

**doe-hs-02 Round 7** (Sample-Set-2_round7.pdf)

- doe-hs-02-r07-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-hs-02-r07-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 8** (Sample-Set-2_round8.pdf)

- doe-hs-02-r08-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 9** (Sample-Set-2_round9.pdf)

- doe-hs-02-r09-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-02-r09-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-02-r09-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 10** (Sample-Set-2_round10.pdf)

- doe-hs-02-r10-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 11** (Sample-Set-2_round11.pdf)

- doe-hs-02-r11-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-02-r11-t17 (p. 9) `possible-lost-formatting`: toss-up 17: equation or symbol layout may not have survived text extraction
-  (p. 3) `stray-line`: text outside any question: "2"

**doe-hs-02 Round 12** (Sample-Set-2_round12.pdf)

- doe-hs-02-r12-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-02-r12-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 13** (Sample-Set-2_round13.pdf)

- doe-hs-02-r13-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction
- doe-hs-02-r13-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 14** (Sample-Set-2_round14.pdf)

- doe-hs-02-r14-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-02-r14-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-02-r14-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-02-r14-t17 (p. 9) `possible-lost-formatting`: toss-up 17: equation or symbol layout may not have survived text extraction
- doe-hs-02-r14-b17 (p. 9) `possible-lost-formatting`: bonus 17: equation or symbol layout may not have survived text extraction

**doe-hs-02 Round 15** (Sample-Set-2_round15.pdf)

- doe-hs-02-r15-t07 (p. 4) `possible-lost-formatting`: toss-up 7: equation or symbol layout may not have survived text extraction
- doe-hs-02-r15-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 1** (Sample-Set-3_Round-1C.pdf)

- doe-hs-03-r01-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 4** (Sample-Set-3_Round-4C.pdf)

- doe-hs-03-r04-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r04-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 5** (Sample-Set-3_Round-5C.pdf)

- doe-hs-03-r05-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r05-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r05-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 6** (Sample-Set-3_Round-6C.pdf)

- doe-hs-03-r06-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r06-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r06-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 7** (Sample-Set-3_Round-7C.pdf)

- doe-hs-03-r07-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r07-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r07-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r07-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 8** (Sample-Set-3_Round-8C.pdf)

- doe-hs-03-r08-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r08-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 9** (Sample-Set-3_Round-9C.pdf)

- doe-hs-03-r09-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 10** (Sample-Set-3_Round-10C.pdf)

- doe-hs-03-r10-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-hs-03-r10-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 11** (Sample-Set-3_Round-11C.pdf)

- doe-hs-03-r11-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 12** (Sample-Set-3_Round-12C.pdf)

- doe-hs-03-r12-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r12-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 13** (Sample-Set-3_Round-13C.pdf)

- doe-hs-03-r13-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 14** (Sample-Set-3_Round-14C.pdf)

- doe-hs-03-r14-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 15** (Sample-Set-3_Round-15C.pdf)

- doe-hs-03-r15-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r15-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 16** (Sample-Set-3_Round-16C.pdf)

- doe-hs-03-r16-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r16-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-03 Round 17** (Sample-Set-3_Round-17C.pdf)

- doe-hs-03-r17-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-03-r17-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-03-r17-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-03-r17-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction
- doe-hs-03-r17-t18 (p. 9) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-hs-03-r17-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 1** (Sample-Set-4_Round1.pdf)

- doe-hs-04-r01-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 2** (Sample-Set-4_Round2.pdf)

- doe-hs-04-r02-t02 (p. 1) `answer-missing`: toss-up 2: no answer found
- doe-hs-04-r02-t02 (p. 1) `image-not-extracted`: toss-up 2: the PDF draws an image here that is not in the text
- doe-hs-04-r02-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-hs-04-r02-b13 (p. 7) `type-mismatch`: bonus 13: printed as short answer but laid out otherwise
- doe-hs-04-r02-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 3** (Sample-Set-4_Round3.pdf)

- doe-hs-04-r03-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-04-r03-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-04-r03-b06 (p. 3) `image-not-extracted`: bonus 6: the PDF draws an image here that is not in the text
- doe-hs-04-r03-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-hs-04-r03-b19 (p. 10) `type-mismatch`: bonus 19: printed as short answer but laid out otherwise

**doe-hs-04 Round 4** (Sample-Set-4_Round4.pdf)

- doe-hs-04-r04-t17 (p. 9) `answer-missing`: toss-up 17: no answer found
- doe-hs-04-r04-t17 (p. 9) `image-not-extracted`: toss-up 17: the PDF draws an image here that is not in the text
- doe-hs-04-r04-t17 (p. 9) `possible-lost-formatting`: toss-up 17: equation or symbol layout may not have survived text extraction
- doe-hs-04-r04-b18 (p. 9) `type-mismatch`: bonus 18: printed as short answer but laid out otherwise

**doe-hs-04 Round 5** (Sample-Set-4_Round5.pdf)

- doe-hs-04-r05-t23 (p. 12) `answer-missing`: toss-up 23: no answer found
- doe-hs-04-r05-t23 (p. 12) `image-not-extracted`: toss-up 23: the PDF draws an image here that is not in the text
- doe-hs-04-r05-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 6** (Sample-Set-4_Round6.pdf)

- doe-hs-04-r06-b18 (p. 9) `image-not-extracted`: bonus 18: the PDF draws an image here that is not in the text
- doe-hs-04-r06-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction
- doe-hs-04-r06-t23 (p. 12) `image-not-extracted`: toss-up 23: the PDF draws an image here that is not in the text
- doe-hs-04-r06-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction
- doe-hs-04-r06-b23 (p. 12) `image-not-extracted`: bonus 23: the PDF draws an image here that is not in the text
- doe-hs-04-r06-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 7** (Sample-Set-4_Round7.pdf)

- doe-hs-04-r07-t09 (p. 5) `image-not-extracted`: toss-up 9: the PDF draws an image here that is not in the text
- doe-hs-04-r07-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-04-r07-t13 (p. 7) `image-not-extracted`: toss-up 13: the PDF draws an image here that is not in the text
- doe-hs-04-r07-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-hs-04-r07-b13 (p. 7) `answer-missing`: bonus 13: no answer found
- doe-hs-04-r07-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-hs-04-r07-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 8** (Sample-Set-4_Round8.pdf)

- doe-hs-04-r08-b09 (p. 5) `type-mismatch`: bonus 9: printed as short answer but laid out otherwise
- doe-hs-04-r08-t12 (p. 6) `image-not-extracted`: toss-up 12: the PDF draws an image here that is not in the text
- doe-hs-04-r08-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-04-r08-b12 (p. 6) `choices-missing`: bonus 12: multiple choice without all four options (W-Z)
- doe-hs-04-r08-b12 (p. 6) `image-not-extracted`: bonus 12: the PDF draws an image here that is not in the text
- doe-hs-04-r08-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-04-r08-t14 (p. 7) `image-not-extracted`: toss-up 14: the PDF draws an image here that is not in the text
- doe-hs-04-r08-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction
- doe-hs-04-r08-b20 (p. 10) `type-mismatch`: bonus 20: printed as short answer but laid out otherwise
- doe-hs-04-r08-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 9** (Sample-Set-4_Round9.pdf)

- doe-hs-04-r09-t01 (p. 1) `answer-missing`: toss-up 1: no answer found
- doe-hs-04-r09-t01 (p. 1) `image-not-extracted`: toss-up 1: the PDF draws an image here that is not in the text
- doe-hs-04-r09-t01 (p. 1) `possible-lost-formatting`: toss-up 1: equation or symbol layout may not have survived text extraction
- doe-hs-04-r09-b01 (p. 1) `image-not-extracted`: bonus 1: the PDF draws an image here that is not in the text
- doe-hs-04-r09-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-hs-04-r09-b06 (p. 3) `answer-missing`: bonus 6: no answer found
- doe-hs-04-r09-b06 (p. 3) `image-not-extracted`: bonus 6: the PDF draws an image here that is not in the text
- doe-hs-04-r09-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-hs-04-r09-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-hs-04-r09-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction
- doe-hs-04-r09-t19 (p. 10) `image-not-extracted`: toss-up 19: the PDF draws an image here that is not in the text
- doe-hs-04-r09-t19 (p. 10) `possible-lost-formatting`: toss-up 19: equation or symbol layout may not have survived text extraction
- doe-hs-04-r09-t21 (p. 11) `type-mismatch`: toss-up 21: printed as short answer but laid out otherwise

**doe-hs-04 Round 10** (Sample-Set-4_Round10.pdf)

- doe-hs-04-r10-t03 (p. 2) `choices-missing`: toss-up 3: multiple choice without all four options (W-Z)
- doe-hs-04-r10-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-hs-04-r10-b03 (p. 2) `answer-missing`: bonus 3: no answer found
- doe-hs-04-r10-b03 (p. 2) `image-not-extracted`: bonus 3: the PDF draws an image here that is not in the text
- doe-hs-04-r10-b03 (p. 2) `possible-lost-formatting`: bonus 3: equation or symbol layout may not have survived text extraction
- doe-hs-04-r10-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-04-r10-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-04-r10-b12 (p. 6) `image-not-extracted`: bonus 12: the PDF draws an image here that is not in the text
- doe-hs-04-r10-t14 (p. 7) `image-not-extracted`: toss-up 14: the PDF draws an image here that is not in the text
- doe-hs-04-r10-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction
- doe-hs-04-r10-b14 (p. 7) `image-not-extracted`: bonus 14: the PDF draws an image here that is not in the text
- doe-hs-04-r10-b14 (p. 7) `possible-lost-formatting`: bonus 14: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 11** (Sample-Set-4_Round11.pdf)

- doe-hs-04-r11-t07 (p. 4) `image-not-extracted`: toss-up 7: the PDF draws an image here that is not in the text
- doe-hs-04-r11-t07 (p. 4) `possible-lost-formatting`: toss-up 7: equation or symbol layout may not have survived text extraction
- doe-hs-04-r11-t09 (p. 5) `image-not-extracted`: toss-up 9: the PDF draws an image here that is not in the text
- doe-hs-04-r11-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-04-r11-b09 (p. 5) `image-not-extracted`: bonus 9: the PDF draws an image here that is not in the text
- doe-hs-04-r11-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 12** (Sample-Set-4_Round12.pdf)

- doe-hs-04-r12-b02 (p. 1) `answer-missing`: bonus 2: no answer found
- doe-hs-04-r12-b02 (p. 1) `image-not-extracted`: bonus 2: the PDF draws an image here that is not in the text
- doe-hs-04-r12-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-04-r12-b09 (p. 5) `image-not-extracted`: bonus 9: the PDF draws an image here that is not in the text
- doe-hs-04-r12-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-04-r12-b18 (p. 9) `image-not-extracted`: bonus 18: the PDF draws an image here that is not in the text
- doe-hs-04-r12-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 13** (Sample-Set-4_Round13.pdf)

- doe-hs-04-r13-t13 (p. 7) `image-not-extracted`: toss-up 13: the PDF draws an image here that is not in the text
- doe-hs-04-r13-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-hs-04-r13-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-hs-04-r13-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction
- doe-hs-04-r13-t20 (p. 10) `type-mismatch`: toss-up 20: printed as short answer but laid out otherwise
- doe-hs-04-r13-t22 (p. 11) `answer-missing`: toss-up 22: no answer found
- doe-hs-04-r13-t22 (p. 11) `image-not-extracted`: toss-up 22: the PDF draws an image here that is not in the text
- doe-hs-04-r13-t22 (p. 11) `possible-lost-formatting`: toss-up 22: equation or symbol layout may not have survived text extraction
- doe-hs-04-r13-b22 (p. 11) `answer-missing`: bonus 22: no answer found
- doe-hs-04-r13-b22 (p. 11) `image-not-extracted`: bonus 22: the PDF draws an image here that is not in the text
- doe-hs-04-r13-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 14** (Sample-Set-4_Round14.pdf)

- doe-hs-04-r14-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-hs-04-r14-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 15** (Sample-Set-4_Round15.pdf)

- doe-hs-04-r15-t03 (p. 2) `image-not-extracted`: toss-up 3: the PDF draws an image here that is not in the text
- doe-hs-04-r15-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-hs-04-r15-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-04-r15-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-04-r15-b06 (p. 3) `image-not-extracted`: bonus 6: the PDF draws an image here that is not in the text
- doe-hs-04-r15-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-hs-04-r15-b11 (p. 6) `type-mismatch`: bonus 11: printed as multiple choice but laid out otherwise
- doe-hs-04-r15-t12 (p. 6) `image-not-extracted`: toss-up 12: the PDF draws an image here that is not in the text
- doe-hs-04-r15-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-04-r15-t14 (p. 7) `answer-missing`: toss-up 14: no answer found
- doe-hs-04-r15-t14 (p. 7) `image-not-extracted`: toss-up 14: the PDF draws an image here that is not in the text
- doe-hs-04-r15-t14 (p. 7) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 16** (Sample-Set-4_Round16.pdf)

- doe-hs-04-r16-b07 (p. 4) `image-not-extracted`: bonus 7: the PDF draws an image here that is not in the text
- doe-hs-04-r16-b07 (p. 4) `possible-lost-formatting`: bonus 7: equation or symbol layout may not have survived text extraction
- doe-hs-04-r16-t14 (p. 8) `type-mismatch`: toss-up 14: printed as multiple choice but laid out otherwise
- doe-hs-04-r16-t18 (p. 10) `answer-missing`: toss-up 18: no answer found
- doe-hs-04-r16-t18 (p. 10) `image-not-extracted`: toss-up 18: the PDF draws an image here that is not in the text
- doe-hs-04-r16-t18 (p. 10) `possible-lost-formatting`: toss-up 18: equation or symbol layout may not have survived text extraction
- doe-hs-04-r16-t23 (p. 13) `type-mismatch`: toss-up 23: printed as short answer but laid out otherwise
- doe-hs-04-r16-t23 (p. 13) `image-not-extracted`: toss-up 23: the PDF draws an image here that is not in the text
- doe-hs-04-r16-t23 (p. 13) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-hs-04 Round 17** (Sample-Set-4_Round17.pdf)

- doe-hs-04-r17-t02 (p. 1) `image-not-extracted`: toss-up 2: the PDF draws an image here that is not in the text
- doe-hs-04-r17-t02 (p. 1) `possible-lost-formatting`: toss-up 2: equation or symbol layout may not have survived text extraction
- doe-hs-04-r17-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-04-r17-t04 (p. 2) `image-not-extracted`: toss-up 4: the PDF draws an image here that is not in the text
- doe-hs-04-r17-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-04-r17-b18 (p. 9) `image-not-extracted`: bonus 18: the PDF draws an image here that is not in the text
- doe-hs-04-r17-b18 (p. 9) `possible-lost-formatting`: bonus 18: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 2** (Sample-Set-5_Round2.pdf)

- doe-hs-05-r02-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction
- doe-hs-05-r02-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction
- doe-hs-05-r02-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 5** (Sample-Set-5_Round5.pdf)

- doe-hs-05-r05-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-05-r05-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 6** (Sample-Set-5_Round6.pdf)

- doe-hs-05-r06-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-05-r06-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-hs-05-r06-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
-  (p. 5) `stray-line`: text outside any question: "n"
-  (p. 8) `stray-line`: text outside any question: "∞"

**doe-hs-05 Round 8** (Sample-Set-5_Round8.pdf)

- doe-hs-05-r08-t07 (p. 4) `possible-lost-formatting`: toss-up 7: equation or symbol layout may not have survived text extraction
- doe-hs-05-r08-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 10** (Sample-Set-5_Round10.pdf)

- doe-hs-05-r10-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-hs-05-r10-t12 (p. 6) `possible-lost-formatting`: toss-up 12: equation or symbol layout may not have survived text extraction
- doe-hs-05-r10-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-05-r10-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction
-  (p. 6) `stray-line`: text outside any question: "sinx − √3/2"

**doe-hs-05 Round 11** (Sample-Set-5_Round11.pdf)

- doe-hs-05-r11-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 12** (Sample-Set-5_Round12.pdf)

- doe-hs-05-r12-b05 (p. 3) `possible-lost-formatting`: bonus 5: equation or symbol layout may not have survived text extraction
- doe-hs-05-r12-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction
- doe-hs-05-r12-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 13** (Sample-Set-5_Round13.pdf)

- doe-hs-05-r13-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 14** (Sample-Set-5_Round14.pdf)

- doe-hs-05-r14-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-05-r14-t16 (p. 8) `possible-lost-formatting`: toss-up 16: equation or symbol layout may not have survived text extraction
- doe-hs-05-r14-t21 (p. 11) `possible-lost-formatting`: toss-up 21: equation or symbol layout may not have survived text extraction

**doe-hs-05 Round 15** (Sample-Set-5_Round15.pdf)

- doe-hs-05-r15-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 1** (Sample-Set-6_Sample6_ROUND1.pdf)

- doe-hs-06-r01-t04 (p. 2) `image-not-extracted`: toss-up 4: the PDF draws an image here that is not in the text
- doe-hs-06-r01-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 2** (Sample-Set-6_Sample6_ROUND2.pdf)

- doe-hs-06-r02-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-hs-06-r02-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
- doe-hs-06-r02-t22 (p. 11) `possible-lost-formatting`: toss-up 22: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 3** (Sample-Set-6_Sample6_ROUND3.pdf)

- doe-hs-06-r03-t19 (p. 10) `image-not-extracted`: toss-up 19: the PDF draws an image here that is not in the text
- doe-hs-06-r03-t19 (p. 10) `possible-lost-formatting`: toss-up 19: equation or symbol layout may not have survived text extraction
- doe-hs-06-r03-t25 (p. 13) `image-not-extracted`: toss-up 25: the PDF draws an image here that is not in the text
- doe-hs-06-r03-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 4** (Sample-Set-6_Sample6_ROUND4.pdf)

- doe-hs-06-r04-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-06-r04-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 5** (Sample-Set-6_Sample6_ROUND5.pdf)

- doe-hs-06-r05-b14 (p. 7) `image-not-extracted`: bonus 14: the PDF draws an image here that is not in the text
- doe-hs-06-r05-b14 (p. 7) `possible-lost-formatting`: bonus 14: equation or symbol layout may not have survived text extraction
- doe-hs-06-r05-t20 (p. 10) `image-not-extracted`: toss-up 20: the PDF draws an image here that is not in the text
- doe-hs-06-r05-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction
- doe-hs-06-r05-t24 (p. 12) `image-not-extracted`: toss-up 24: the PDF draws an image here that is not in the text
- doe-hs-06-r05-t24 (p. 12) `possible-lost-formatting`: toss-up 24: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 6** (Sample-Set-6_Sample6_ROUND6.pdf)

- doe-hs-06-r06-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 7** (Sample-Set-6_Sample6_ROUND7.pdf)

- doe-hs-06-r07-b22 (p. 11) `image-not-extracted`: bonus 22: the PDF draws an image here that is not in the text
- doe-hs-06-r07-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 8** (Sample-Set-6_Sample6_ROUND8.pdf)

- doe-hs-06-r08-t05 (p. 3) `image-not-extracted`: toss-up 5: the PDF draws an image here that is not in the text
- doe-hs-06-r08-t05 (p. 3) `possible-lost-formatting`: toss-up 5: equation or symbol layout may not have survived text extraction
- doe-hs-06-r08-b13 (p. 7) `image-not-extracted`: bonus 13: the PDF draws an image here that is not in the text
- doe-hs-06-r08-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 9** (Sample-Set-6_Sample6_ROUND9.pdf)

- doe-hs-06-r09-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-06-r09-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-06-r09-b12 (p. 6) `image-not-extracted`: bonus 12: the PDF draws an image here that is not in the text
- doe-hs-06-r09-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-06-r09-t20 (p. 10) `image-not-extracted`: toss-up 20: the PDF draws an image here that is not in the text
- doe-hs-06-r09-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction
- doe-hs-06-r09-b25 (p. 13) `image-not-extracted`: bonus 25: the PDF draws an image here that is not in the text
- doe-hs-06-r09-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 10** (Sample-Set-6_Sample6_ROUND10.pdf)

- doe-hs-06-r10-t01 (p. 1) `image-not-extracted`: toss-up 1: the PDF draws an image here that is not in the text
- doe-hs-06-r10-t01 (p. 1) `possible-lost-formatting`: toss-up 1: equation or symbol layout may not have survived text extraction
- doe-hs-06-r10-b01 (p. 1) `image-not-extracted`: bonus 1: the PDF draws an image here that is not in the text
- doe-hs-06-r10-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction
- doe-hs-06-r10-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-06-r10-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-06-r10-b20 (p. 10) `image-not-extracted`: bonus 20: the PDF draws an image here that is not in the text
- doe-hs-06-r10-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction
- doe-hs-06-r10-b25 (p. 13) `image-not-extracted`: bonus 25: the PDF draws an image here that is not in the text
- doe-hs-06-r10-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 11** (Sample-Set-6_Sample6_ROUND11.pdf)

- doe-hs-06-r11-b04 (p. 2) `image-not-extracted`: bonus 4: the PDF draws an image here that is not in the text
- doe-hs-06-r11-b04 (p. 2) `possible-lost-formatting`: bonus 4: equation or symbol layout may not have survived text extraction
- doe-hs-06-r11-t22 (p. 11) `image-not-extracted`: toss-up 22: the PDF draws an image here that is not in the text
- doe-hs-06-r11-t22 (p. 11) `possible-lost-formatting`: toss-up 22: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 12** (Sample-Set-6_Sample6_ROUND12.pdf)

- doe-hs-06-r12-b10 (p. 5) `image-not-extracted`: bonus 10: the PDF draws an image here that is not in the text
- doe-hs-06-r12-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-hs-06-r12-b16 (p. 8) `image-not-extracted`: bonus 16: the PDF draws an image here that is not in the text
- doe-hs-06-r12-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 13** (Sample-Set-6_Sample6_ROUND13.pdf)

- doe-hs-06-r13-b03 (p. 2) `type-mismatch`: bonus 3: printed as short answer but laid out otherwise
- doe-hs-06-r13-t11 (p. 6) `image-not-extracted`: toss-up 11: the PDF draws an image here that is not in the text
- doe-hs-06-r13-t11 (p. 6) `possible-lost-formatting`: toss-up 11: equation or symbol layout may not have survived text extraction
- doe-hs-06-r13-b19 (p. 10) `image-not-extracted`: bonus 19: the PDF draws an image here that is not in the text
- doe-hs-06-r13-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction
- doe-hs-06-r13-b22 (p. 11) `choices-missing`: bonus 22: multiple choice without all four options (W-Z)
- doe-hs-06-r13-b22 (p. 11) `image-not-extracted`: bonus 22: the PDF draws an image here that is not in the text
- doe-hs-06-r13-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 14** (Sample-Set-6_Sample6_ROUND14.pdf)

- doe-hs-06-r14-t04 (p. 2) `image-not-extracted`: toss-up 4: the PDF draws an image here that is not in the text
- doe-hs-06-r14-t04 (p. 2) `possible-lost-formatting`: toss-up 4: equation or symbol layout may not have survived text extraction
- doe-hs-06-r14-t06 (p. 3) `image-not-extracted`: toss-up 6: the PDF draws an image here that is not in the text
- doe-hs-06-r14-t06 (p. 3) `possible-lost-formatting`: toss-up 6: equation or symbol layout may not have survived text extraction
- doe-hs-06-r14-b12 (p. 6) `image-not-extracted`: bonus 12: the PDF draws an image here that is not in the text
- doe-hs-06-r14-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-06-r14-b20 (p. 10) `image-not-extracted`: bonus 20: the PDF draws an image here that is not in the text
- doe-hs-06-r14-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-06 Round 15** (Sample-Set-6_Sample6_ROUND15.pdf)

- doe-hs-06-r15-b06 (p. 3) `answer-missing`: bonus 6: no answer found
- doe-hs-06-r15-b06 (p. 3) `image-not-extracted`: bonus 6: the PDF draws an image here that is not in the text
- doe-hs-06-r15-b06 (p. 3) `possible-lost-formatting`: bonus 6: equation or symbol layout may not have survived text extraction
- doe-hs-06-r15-t14 (p. 8) `image-not-extracted`: toss-up 14: the PDF draws an image here that is not in the text
- doe-hs-06-r15-t14 (p. 8) `possible-lost-formatting`: toss-up 14: equation or symbol layout may not have survived text extraction
- doe-hs-06-r15-b14 (p. 8) `image-not-extracted`: bonus 14: the PDF draws an image here that is not in the text
- doe-hs-06-r15-b14 (p. 8) `possible-lost-formatting`: bonus 14: equation or symbol layout may not have survived text extraction
- doe-hs-06-r15-b20 (p. 11) `image-not-extracted`: bonus 20: the PDF draws an image here that is not in the text
- doe-hs-06-r15-b20 (p. 11) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 1** (Sample-Set-7_ROUND-1.pdf)

- doe-hs-07-r01-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-07-r01-t19 (p. 10) `choices-reordered`: toss-up 19: options printed out of letter order; listed W, X, Y, Z with DOE's letters

**doe-hs-07 Round 2** (Sample-Set-7_ROUND-2.pdf)

- doe-hs-07-r02-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-hs-07-r02-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
- doe-hs-07-r02-b23 (p. 12) `possible-lost-formatting`: bonus 23: equation or symbol layout may not have survived text extraction
-  (p. 8) `stray-line`: text outside any question: "1 1"

**doe-hs-07 Round 3** (Sample-Set-7_ROUND-3.pdf)

- doe-hs-07-r03-t01 (p. 1) `possible-lost-formatting`: toss-up 1: equation or symbol layout may not have survived text extraction
- doe-hs-07-r03-b01 (p. 1) `possible-lost-formatting`: bonus 1: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 4** (Sample-Set-7_ROUND-4.pdf)

- doe-hs-07-r04-b25 (p. 13) `possible-lost-formatting`: bonus 25: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 5** (Sample-Set-7_ROUND-5.pdf)

- doe-hs-07-r05-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-07-r05-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 6** (Sample-Set-7_ROUND-6.pdf)

- doe-hs-07-r06-t14 (p. 7) `choice-letters-fixed`: toss-up 14: option letters misprinted in the PDF; read as W, X, Y, Z in order

**doe-hs-07 Round 7** (Sample-Set-7_ROUND-7.pdf)

- doe-hs-07-r07-t05 (p. 3) `possible-lost-formatting`: toss-up 5: equation or symbol layout may not have survived text extraction
- doe-hs-07-r07-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-hs-07-r07-t23 (p. 12) `possible-lost-formatting`: toss-up 23: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 8** (Sample-Set-7_ROUND-8.pdf)

- doe-hs-07-r08-t25 (p. 13) `choice-letters-fixed`: toss-up 25: option letters misprinted in the PDF; read as W, X, Y, Z in order

**doe-hs-07 Round 9** (Sample-Set-7_ROUND-9.pdf)

- doe-hs-07-r09-b10 (p. 5) `type-mismatch`: bonus 10: printed as short answer but laid out otherwise
- doe-hs-07-r09-b12 (p. 6) `possible-lost-formatting`: bonus 12: equation or symbol layout may not have survived text extraction
- doe-hs-07-r09-b20 (p. 10) `choices-reordered`: bonus 20: options printed out of letter order; listed W, X, Y, Z with DOE's letters
- doe-hs-07-r09-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 10** (Sample-Set-7_ROUND-10.pdf)

- doe-hs-07-r10-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-07-r10-t20 (p. 10) `possible-lost-formatting`: toss-up 20: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 11** (Sample-Set-7_ROUND-11.pdf)

- doe-hs-07-r11-t15 (p. 8) `possible-lost-formatting`: toss-up 15: equation or symbol layout may not have survived text extraction
- doe-hs-07-r11-b15 (p. 8) `possible-lost-formatting`: bonus 15: equation or symbol layout may not have survived text extraction
- doe-hs-07-r11-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 13** (Sample-Set-7_ROUND-13.pdf)

- doe-hs-07-r13-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-hs-07-r13-b19 (p. 10) `possible-lost-formatting`: bonus 19: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 14** (Sample-Set-7_ROUND-14.pdf)

- doe-hs-07-r14-t01 (p. 1) `choice-letters-fixed`: toss-up 1: option letters misprinted in the PDF; read as W, X, Y, Z in order
- doe-hs-07-r14-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-hs-07-r14-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-07-r14-b16 (p. 8) `possible-lost-formatting`: bonus 16: equation or symbol layout may not have survived text extraction
- doe-hs-07-r14-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 15** (Sample-Set-7_ROUND-15.pdf)

- doe-hs-07-r15-b02 (p. 1) `possible-lost-formatting`: bonus 2: equation or symbol layout may not have survived text extraction
- doe-hs-07-r15-b08 (p. 4) `possible-lost-formatting`: bonus 8: equation or symbol layout may not have survived text extraction
- doe-hs-07-r15-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 16** (Sample-Set-7_ROUND-16.pdf)

- doe-hs-07-r16-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction

**doe-hs-07 Round 17** (Sample-Set-7_ROUND-17.pdf)

- doe-hs-07-r17-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-hs-07-r17-b10 (p. 5) `possible-lost-formatting`: bonus 10: equation or symbol layout may not have survived text extraction
- doe-hs-07-r17-t25 (p. 13) `possible-lost-formatting`: toss-up 25: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 2** (Sample-Set-8_Round-2-A.pdf)

- doe-hs-08-r02-b11 (p. 6) `possible-lost-formatting`: bonus 11: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 4** (Sample-Set-8_Round-4-A.pdf)

- doe-hs-08-r04-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-hs-08-r04-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 6** (Sample-Set-8_Round-6-A.pdf)

- doe-hs-08-r06-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 7** (Sample-Set-8_Round-7-A.pdf)

- doe-hs-08-r07-b17 (p. 9) `possible-lost-formatting`: bonus 17: equation or symbol layout may not have survived text extraction
- doe-hs-08-r07-t21 (p. 11) `possible-lost-formatting`: toss-up 21: equation or symbol layout may not have survived text extraction
- doe-hs-08-r07-b21 (p. 11) `possible-lost-formatting`: bonus 21: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 8** (Sample-Set-8_Round-8-A.pdf)

- doe-hs-08-r08-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction
- doe-hs-08-r08-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 9** (Sample-Set-8_Round-9-A.pdf)

- doe-hs-08-r09-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction
- doe-hs-08-r09-b13 (p. 7) `possible-lost-formatting`: bonus 13: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 10** (Sample-Set-8_Round-10-A.pdf)

- doe-hs-08-r10-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 11** (Sample-Set-8_Round-11-A.pdf)

- doe-hs-08-r11-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction
- doe-hs-08-r11-t10 (p. 5) `possible-lost-formatting`: toss-up 10: equation or symbol layout may not have survived text extraction
- doe-hs-08-r11-b22 (p. 11) `possible-lost-formatting`: bonus 22: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 13** (Sample-Set-8_Round-13-A.pdf)

- doe-hs-08-r13-b04 (p. 2) `mc-answer-mismatch`: bonus 4: answer "Y) 20 cm" does not match option Y
- doe-hs-08-r13-t13 (p. 7) `possible-lost-formatting`: toss-up 13: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 14** (Sample-Set-8_Round-14-A.pdf)

- doe-hs-08-r14-b20 (p. 10) `type-mismatch`: bonus 20: printed as short answer but laid out otherwise
- doe-hs-08-r14-b20 (p. 10) `possible-lost-formatting`: bonus 20: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 15** (Sample-Set-8_Round-15-A.pdf)

- doe-hs-08-r15-t09 (p. 5) `possible-lost-formatting`: toss-up 9: equation or symbol layout may not have survived text extraction
- doe-hs-08-r15-b09 (p. 5) `possible-lost-formatting`: bonus 9: equation or symbol layout may not have survived text extraction

**doe-hs-08 Round 16** (Sample-Set-8_Round-16-A.pdf)

- doe-hs-08-r16-t03 (p. 2) `type-mismatch`: toss-up 3: printed as short answer but laid out otherwise
- doe-hs-08-r16-t03 (p. 2) `possible-lost-formatting`: toss-up 3: equation or symbol layout may not have survived text extraction

**doe-hs-09 Round 13** (Sample-Set-9_RegionalHS_13A.pdf)

- doe-hs-09-r13-t11 (p. 6) `choice-letters-fixed`: toss-up 11: option letters misprinted in the PDF; read as W, X, Y, Z in order
- doe-hs-09-r13-t20 (p. 10) `type-mismatch`: toss-up 20: printed as short answer but laid out otherwise

**doe-hs-09 Round 15** (Sample-Set-9_RegionalHS_15A.pdf)

- doe-hs-09-r15-t11 (p. 6) `choice-letters-fixed`: toss-up 11: option letters misprinted in the PDF; read as W, X, Y, Z in order

**doe-hs-09 Round 17** (Sample-Set-9_RegionalHS_17A.pdf)

- doe-hs-09-r17-t08 (p. 4) `type-mismatch`: toss-up 8: printed as multiple choice but laid out otherwise

**doe-hs-10 Round 16** (Sample-Set-10_16A_HS_Reg_2016.pdf)

- doe-hs-10-r16-t18 (p. 9) `kind-inferred`: toss-up 18: TOSS-UP/BONUS marker missing; kind inferred

**doe-hs-11 Round 17** (Sample-Set-11_HS_17A.pdf)

- doe-hs-11-r17-b09 (p. 5) `choice-letters-fixed`: bonus 9: option letters misprinted in the PDF; read as W, X, Y, Z in order

**doe-hs-17 Round 9** (Sample-Set-17_2022-HS-9.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-hs-17 Round 13** (Sample-Set-17_2022-HS-13.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."

**doe-hs-17 Round 14** (Sample-Set-17_2022-HS-14.pdf)

-  (p. 18) `stray-line`: text outside any question: "Before we leave, let’s confirm the team’s score. What score does the"
-  (p. 18) `stray-line`: text outside any question: "Official Scorekeeper have? And what is the final score in the Chat"
-  (p. 18) `stray-line`: text outside any question: "Box? Does anyone disagree?"
-  (p. 18) `stray-line`: text outside any question: "I’d like to remind the Scorekeeper to submit the official scoresheet."
-  (p. 18) `stray-line`: text outside any question: "Best of luck to the team and thanks for competing in today’s event."
