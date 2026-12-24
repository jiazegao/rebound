/**
 * Answers that DOE's own keys get wrong, corrected.
 *
 * The misprints in doeErrata.ts have the right words beside the wrong letter; these change what the answer is. They come
 * from a check of the whole library in December 2026. A model on the maintainer's computer answered every question and
 * disputed some keys. Claude Opus 5.6 then answered the disputed questions before it saw DOE's keys, and judged each key
 * beside the page as DOE printed it. An entry is here when both called DOE's answer wrong. No expert in the subject has
 * read them, so the note under each answer says that the check was an AI's.
 *
 * The build applies them after parsing, and stops with an error if DOE's answer line is no longer the one an entry was
 * written for. The note quotes DOE's answer, because the question then carries the corrected line everywhere: in games,
 * drills, printed packets and the answer checker.
 */
import { answerLine } from '../studio';
import type { Letter, Question, Round } from '../schema';

export interface DoeKeyCorrection {
  /** Question id, e.g. "doe-hs-01-r13-t19". */
  id: string;
  /** DOE's complete answer line, as parsed from the PDF (the question's `answerRaw`). */
  printed: string;
  /** Multiple choice: the right choice. */
  answerLetter?: Letter;
  /** Short answer: the right answer, and what else to accept or refuse. */
  answer?: string;
  accept?: string[];
  reject?: string[];
  /** Notes of DOE's answer line that still hold. The others go: they explain the wrong answer. */
  keepNotes?: string[];
  /**
   * Why DOE's answer is wrong, in a sentence or two that a student can follow. With neither a letter nor an answer above,
   * the question has no clearly right answer: DOE's stays, and this says why it is doubtful.
   */
  why: string;
  /** Date of the check. */
  checked: string;
}

export const DOE_KEY_CORRECTIONS: DoeKeyCorrection[] = [
  // High school
  {
    id: 'doe-hs-01-r13-t19',
    printed: 'X) MICROSCALE',
    answerLetter: 'W',
    why: 'A land breeze reaches tens of kilometers and lasts for hours, which makes it mesoscale. Microscale motions, such as gusts and eddies, are under about 1 kilometer across.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-01-r14-b19',
    printed: 'Y) SOUTHWESTERLY',
    answerLetter: 'X',
    why: 'In the Northern Hemisphere air circles a low counterclockwise and spirals inward, so east of the center the wind comes from the southeast.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-01-r14-t25',
    printed: 'MATRIX',
    answer: 'INTERMEMBRANE SPACE',
    accept: ['SPACE BETWEEN THE INNER AND OUTER MEMBRANES'],
    why: 'The electron transport chain pumps hydrogen ions out of the matrix into the intermembrane space. They flow back into the matrix through ATP synthase.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-01-r16-b21',
    printed: '200 (Solution: λ_(max) = 3 × 10⁶/15,000 K = 200 nm)',
    answer: '193',
    why: 'Wien’s law gives 2,898,000 ÷ 15,000 = 193 nanometers. DOE rounded the constant up to 3 million, which is too rough for an answer to the nearest nanometer.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-01-r17-b21',
    printed: '114 (Solution: 3.26 × 35.00 = 114.1)',
    answer: '114,100',
    accept: ['114,155', '114,170', '114,000'],
    why: '35.00 kiloparsecs is 35,000 parsecs, and a parsec is 3.26 light-years, so the light traveled for 3.26 × 35,000 = 114,100 years. DOE’s 114 is in thousands of years.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-01-r17-t21',
    printed: 'HYDROGEN; HELIUM; CARBON',
    answer: 'OXYGEN; HELIUM; HYDROGEN',
    why: 'The question asks for least to most, and hydrogen is the most abundant. By mass the Sun’s surface is about 73% hydrogen, 25% helium, 0.8% oxygen and 0.3% carbon, so the third is oxygen.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r01-b11',
    printed: 'W) AMPHIBOLITE',
    answerLetter: 'Y',
    why: 'Schistosity is the layering of aligned flat minerals such as mica, and it is what defines schist. Amphibolite is mostly hornblende and plagioclase, with little mica.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r01-t19',
    printed: 'Z) LEAVING SOME WATER IN THE RECEIVING ERLENMEYER FLASK BEFORE ADDING THE ACID',
    answerLetter: 'Y',
    why: 'Water already in the flask does not change how much acid is added, so the result stays the same. Misreading the burette changes the volume of base in the calculation.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r08-b11',
    printed: '0.89',
    answer: '0.65',
    why: 'E = 0.77 − 0.0592 log(0.05/0.0005) = 0.77 − 0.0592 × 2 = 0.65 volts. There is 100 times more of the reduced ion, so the potential has to be below 0.77. DOE’s 0.89 has the ratio upside down.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r09-b19',
    printed: '0',
    answer: '90,000',
    accept: ['9 × 10⁴'],
    why: 'Inside an evenly charged sphere the field is kQr/R³ = (9 × 10⁹)(5 × 10⁻⁶)(0.25)/(0.5)³ = 90,000. It is 0 only when all the charge is on the surface.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r13-b17',
    printed: '4, 2, 3, 1',
    why: 'Still air insulates well, so a 3.5-inch air space (R about 1) cannot come below half-inch drywall (about 0.45). The order of the rest depends on the table: by the materials alone it is 3, 2, 1, 4.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r14-b07',
    printed: '4P, 4D, 4F, 2P (DO NOT ACCEPT: 4S AND 2S)',
    answer: 'P SUBLEVELS',
    accept: ['P', 'ANY P SUBLEVEL', 'P ORBITALS', '3P, 4P, 5P, AND SO ON'],
    why: 'In one step the quantum number l has to change by exactly 1, so an s electron (l = 0) can only go to a p sublevel (l = 1). Moves to 4d and 4f break that rule.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r14-t15',
    printed: '1, 2, 3, 4 (ACCEPT: FRESH SNOW, OLD SNOW, WATER AT A SMALL ZENITH ANGLE, SHORT GRASS)',
    answer: '1, 2, 4, 3',
    accept: ['FRESH SNOW, OLD SNOW, SHORT GRASS, WATER AT A SMALL ZENITH ANGLE'],
    why: 'A small zenith angle means that the Sun is high, and then water reflects only a few percent of the light. Short grass reflects about 25%, so water comes last.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-02-r15-t17',
    printed: 'FREQUENCY',
    answer: 'VOLTAGE',
    accept: ['CURRENT', 'RESISTANCE', 'RESISTANCE OF THE CONDUCTOR'],
    why: 'Losses are mostly I²R heating, so they depend on the current, which a higher voltage lowers, and on the line’s resistance. All the lines of a grid run at the same frequency.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-03-r04-t17',
    printed: 'RED',
    answer: 'BLUE',
    why: 'The angle of refraction is measured from the normal. Glass bends blue light the most, toward the normal, so blue has the smallest angle and red the largest.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-03-r11-b10',
    printed: 'X) DESCENDING LIMB OF THE LOOP OF HENLE',
    answerLetter: 'Y',
    why: 'The proximal convoluted tubule takes back about two-thirds of the filtered water. The descending limb of the loop of Henle takes back only some 10 to 20%.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-03-r15-t21',
    printed: 'ULTRAVIOLET (ACCEPT: UV)',
    answer: 'VISIBLE',
    accept: ['VISIBLE LIGHT', 'OPTICAL'],
    why: 'Supernovae are found by telescopes that photograph galaxies again and again in visible light. The ozone layer blocks most ultraviolet light, so few are first seen there.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r04-b18',
    printed: 'W) COLLIDING AIR MASSES',
    answerLetter: 'Z',
    why: 'The prevailing surface winds near the equator are the trade winds, which blow steadily from east to west. Colliding air masses belong to the polar front.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r05-t07',
    printed: 'W) UNITED STATES',
    why: 'None of the choices supplied most of it. U.S. mines gave only about 14% of the uranium that U.S. reactors bought in 2009. The main suppliers were Canada, Australia, Russia and Kazakhstan.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r06-t17',
    printed: 'W) CRUST',
    answerLetter: 'X',
    why: 'As a whole the Moon is close to Earth’s mantle: silicate rock rich in iron and magnesium, with a density of about 3.3 g/cm³. The crust is lighter, at about 2.7 to 3.0 g/cm³.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r10-t20',
    printed: 'ULNAR',
    answer: 'RADIAL',
    accept: ['RADIAL NERVE', 'SUPERFICIAL BRANCH OF THE RADIAL NERVE'],
    why: 'In anatomical position the lateral side of the hand is the thumb side, and the radial nerve supplies its back. The ulnar nerve supplies the side of the little finger.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r12-t04',
    printed: 'Y) CLUSTER',
    answerLetter: 'X',
    why: 'The student sorted classmates by hair color and then drew a random sample from inside each group, which is stratified sampling. Cluster sampling picks whole groups at random.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-04-r17-t12',
    printed: 'W) NORTH AMERICA, ALONG THE EASTERN COAST OF MAINE',
    answerLetter: 'Z',
    why: 'Each summer the monsoon winds push water away from India’s west coast, and the nutrient-rich water that rises feeds large plankton blooms. Off eastern Maine it is strong tides that do most of the mixing.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r01-b14',
    printed: 'NATURAL GAS, KEROSENE, WOOD, COAL (ACCEPT: 3, 4, 1, 2)',
    answer: 'KEROSENE, WOOD, NATURAL GAS, COAL',
    accept: ['4, 1, 3, 2', 'KEROSENE, WOOD, COAL, NATURAL GAS', '4, 1, 2, 3'],
    why: 'The question asks for the yearly total. In 2009 kerosene gave about 3 million metric tons, wood 184 million, natural gas 1,165 million and coal 1,841 million. Natural gas has since passed coal, so the list with those two swapped is accepted as well.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r01-t12',
    printed: 'CENTER (ACCEPT: MIDDLE)',
    answer: 'OUTER EDGE',
    accept: ['EDGE', 'OUTSIDE', 'PERIMETER', 'FARTHEST FROM THE CENTER'],
    why: 'The pressure in a vortex is lowest at the center and rises toward the outside, where the fluid moves more slowly.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r02-b16',
    printed: 'H₂, B₂, ClBr (ACCEPT: 1, 2, AND 3)',
    answer: 'H₂ AND B₂',
    accept: ['1 AND 2'],
    why: 'Losing an electron weakens a bond only if the electron was in a bonding orbital, as in H₂ and B₂. In ClBr and OF the highest electrons are in antibonding orbitals, so losing one makes the bond stronger.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r03-b23',
    printed: '25',
    answer: '0.025',
    why: '1 nanogram is 10⁻¹² kilogram, so E = mc² = 90,000 joules, and a kilowatt hour is 3,600,000 joules. DOE’s 25 is in watt hours.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r06-b17',
    printed: 'PECCARIES, CAMELS, AND GOATS (ACCEPT: 1, 2, AND 3)',
    answer: 'PECCARIES, CAMELS, GOATS, AND BISON',
    accept: ['1, 2, 3, AND 4'],
    why: 'Bison belong to the cattle family, as goats do, and walk on two toes too. Only horses, which walk on one, are odd-toed.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r06-t12',
    printed: 'W) DRY',
    answerLetter: 'Y',
    why: 'A primary cell is by definition one that cannot be recharged. “Dry” only says that the electrolyte is a paste, and some dry cells, such as nickel-cadmium ones, are rechargeable.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r07-b04',
    printed: '-277,500; SPONTANEOUS [NOTE: read (g) as GASEOUS; (l) = LIQUID]',
    answer: '-257,220; SPONTANEOUS',
    accept: ['-257,000; SPONTANEOUS', '-257,770; SPONTANEOUS'],
    keepNotes: ['NOTE: read (g) as GASEOUS; (l) = LIQUID'],
    why: 'ΔG = ΔH − TΔS = −290,000 + 298 × 110 = −257,220 joules at room temperature. DOE’s number would need a temperature of about 114 kelvins.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r08-b03',
    printed: 'REVERSE',
    answer: 'NORMAL',
    accept: ['NORMAL FAULT'],
    why: 'When the hanging wall moves down, the fault is a normal fault. In a reverse fault it moves up.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r09-b20',
    printed: 'PSEUDOCOELOM',
    answer: 'COELOM',
    accept: ['TRUE COELOM'],
    why: 'A cavity formed within the mesoderm, and so lined by it on all sides, is a true coelom. A pseudocoelom lies between the mesoderm and the gut.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r12-b15',
    printed: 'MANGANESE, MAGNESIUM, AND SELENIUM (ACCEPT: 1, 2, AND 5)',
    answer: 'MANGANESE AND SELENIUM',
    accept: ['1 AND 5'],
    why: 'Magnesium is essential but not a trace element: the body holds about 25 grams of it and needs a few hundred milligrams a day. Trace elements are needed in amounts under about 100 milligrams a day.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r13-b11',
    printed: 'MOLECULAR OXYGEN, CARBON TETRACHLORIDE, CHLOROFORM, WATER, SODIUM CHLORIDE (ACCEPT: 4, 1, 5, 2, 3)',
    answer: 'MOLECULAR OXYGEN, CHLOROFORM, CARBON TETRACHLORIDE, WATER, SODIUM CHLORIDE',
    accept: ['4, 5, 1, 2, 3'],
    why: 'Chloroform melts at about −64 °C and carbon tetrachloride at about −23 °C, so chloroform comes before it.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r14-b01',
    printed: 'ELECTRON CAPTURE, ARGON-37',
    answer: 'POSITRON EMISSION, ARGON-37',
    accept: ['BETA PLUS DECAY, ARGON-37', 'BETA PLUS, ARGON-37'],
    why: 'Potassium-37 has too many protons and decays by positron emission. Electron capture happens in fewer than 1 in 1,000 of its decays.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-05-r15-b21',
    printed: '70',
    answer: '20',
    why: 'Doubling the area divides the terminal speed by √2, which gives 71 kilometers per hour, or about 20 meters per second. DOE’s 70 is in kilometers per hour.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r03-t07',
    printed: 'X) THEY HAVE A WELL-DEVELOPED VASCULAR SYSTEM',
    answerLetter: 'W',
    why: 'Despite the name, spike mosses are vascular plants (lycophytes) and have true roots, so the statement that they have none is the false one.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r07-t03',
    printed: 'W) FLUORINE',
    answerLetter: 'Z',
    why: 'Chlorine has the greatest electron affinity of all the elements: 3.61 eV, against 3.40 for fluorine, whose small atom repels an added electron more. Fluorine is the most electronegative, which is a different property.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r10-t02',
    printed: 'W) WHERE DNA REPLICATION BEGINS, FOUND ON THE DNA TEMPLATE',
    answerLetter: 'X',
    why: 'The TATA box is part of a gene’s promoter, in the DNA, and helps place RNA polymerase where transcription begins. DNA replication begins at origins of replication.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r11-b17',
    printed: '3.2',
    answer: '4.2',
    why: 'The acid and its conjugate base are equally concentrated, so pH = pKa + log 1 = 4.2. A pH of 3.2 would need ten times as much acid as benzoate.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r12-b25',
    printed: 'X) THE INSIDE OF THE CELL IS HYPOTONIC TO THE OUTSIDE OF THE CELL, SO WATER ENTERS THE CELL THROUGH OSMOSIS',
    answerLetter: 'W',
    why: 'Water moves by osmosis toward the side with more dissolved in it. The inside of a Paramecium has more dissolved in it than fresh water, so it is hypertonic and water flows in.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r13-b08',
    printed: '10',
    answer: '5',
    why: 'Each plate feels only the other plate’s field, which is half of the field between them, so F = CV²/(2d) = 5 newtons. DOE’s 10 leaves out the half.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-06-r13-b09',
    printed: '-5',
    answer: '5',
    accept: ['+5'],
    reject: ['-5'],
    why: 'A decrease means that ΔG is −1,500. With ΔH = 0, ΔS = −ΔG/T = 1,500/300 = +5. At constant enthalpy, free energy can only fall if entropy rises.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-07-r08-b02',
    printed: '4',
    answer: '6',
    why: 'pH = pKa + log(base/acid) = 5 + log 10 = 6. A pH of 4 belongs to the opposite ratio, ten times more acid than base.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-07-r17-b03',
    printed: 'Y) 90°',
    why: 'Unpolarized light is scattered in proportion to 1 + cos²θ: 2 at 0° and 180°, 1.5 at 45°, and only 1 at 90°. So 90° is the weakest of the four, and 0° and 180° tie for the strongest.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r05-t19',
    printed: '1, 2, AND 3 (ACCEPT: ALL OF THEM)',
    answer: '1 AND 2',
    accept: ['PHOTON AND GLUON'],
    why: 'The Standard Model leaves gravity out, and the graviton is a hypothetical particle that nobody has observed.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r09-b11',
    printed: 'PSEUDOCOELOM',
    answer: 'COELOM',
    accept: ['TRUE COELOM'],
    why: 'A cavity formed within the mesoderm, and so lined by it on all sides, is a true coelom. A pseudocoelom lies between the mesoderm and the gut.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r10-t16',
    printed: 'X) 50%',
    answerLetter: 'Z',
    why: 'Natural gas has almost no sulfur in it, so a plant that switches from coal gives off about 99% less sulfur dioxide, and 90% is the closest choice. About 50% is the cut in carbon dioxide.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r12-t23',
    printed: 'W) SPHALERITE',
    answerLetter: 'Z',
    why: 'Garnet is a classic mineral of metamorphosed shale, and sphalerite is an ore of zinc. (Quartz is usually there too, but it was already in the shale.)',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r13-t11',
    printed: 'Y) CHERT NODULES',
    why: 'What is left when a limestone dissolves is usually mostly clay, with some quartz, which would make Z the answer. Chert leads only in limestones with chert nodules.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r14-t07',
    printed: '7300',
    answer: '8500',
    why: 'The observed wavelength is 1216 × (1 + z) = 1216 × 7 = 8512 angstroms. DOE’s 7300 is 1216 × 6, which is only the size of the shift.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r16-t17',
    printed: 'W) FREQUENCY MODULATION',
    why: 'Large batteries do all four. Holding the grid’s frequency steady is one of their main jobs, because they can take in or give out power almost at once.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-08-r17-b03',
    printed: '3 (ACCEPT: INCREASING THE RATE CONSTANT)',
    answer: 'NONE',
    accept: ['NONE OF THEM'],
    why: 'The half-life of a first-order reaction is ln 2 divided by the rate constant. The concentration does not matter, and a larger rate constant makes the half-life shorter.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-09-r17-t23',
    printed: '1, 2, 3',
    answer: '1 AND 3',
    why: 'At constant temperature PV stays constant, so the pressure falls as the gas expands, and statement 2 is false.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r11-b20',
    printed: '30',
    answer: '29',
    why: 'For cooling, the best possible value is the cold temperature over the difference: 290/(300 − 290) = 29. DOE’s 30 is 300/10, the value for a heat pump that warms a room.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r12-b13',
    printed: '5',
    answer: '20',
    why: 'The number is 100!/20!. 100! has 24 factors of 5 and 20! has 4, so 20 are left. DOE’s 5 is the answer for 100 objects taken 20 at a time.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r12-b19',
    printed: '1',
    answer: '1 AND 2',
    why: 'Statement 2 is true as well: carbon monoxide is best known for its complexes with neutral metal atoms, such as Ni(CO)₄ and Fe(CO)₅.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r13-t12',
    printed: 'X) BENZOIC ACID',
    answerLetter: 'W',
    why: 'Silica holds back polar compounds. Benzene is the only choice with no polar group, so it travels farthest and has the largest retention factor. Benzoic acid sticks the most.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r15-t22',
    printed: '1 AND 2',
    answer: 'ALL',
    accept: ['1, 2, AND 3', 'ALL OF THEM'],
    why: 'Gravity acts on energy and not only on mass, so it affects massless particles too, as it bends light. (The Standard Model itself leaves gravity out.)',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-11-r16-t06',
    printed: 'W) EASIER TO OXIDIZE',
    why: 'Early transition metals are easier to oxidize than late ones, so W is true. The other three are usually taught as true as well, which leaves no right choice.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-12-r07-t21',
    printed: '1, 3, 2',
    answer: '1, 2, 3',
    accept: ['LITHIUM, OXYGEN, SULFUR'],
    why: 'The measured values are about 60 kJ/mol for lithium, 141 for oxygen and 200 for sulfur. Oxygen’s atom is so small that it repels an added electron more strongly than sulfur’s does.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-12-r09-t09',
    printed: 'W) 1',
    answerLetter: 'X',
    why: 'The measured pKa of cyanamide is about 10.3, which is closer to 15 than to 1.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-12-r17-b08',
    printed: 'ALL',
    answer: '1 AND 3',
    why: 'Statement 2 is backwards: uric acid costs an animal more energy than urea. What the animal gains is that it loses very little water.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-14-r08-b06',
    printed: '1, 3',
    answer: '3',
    accept: ['3 ONLY'],
    why: 'The usual running buffer holds only Tris, glycine and SDS. Adding antioxidant to the inner chamber is an extra step of some commercial kits, and SDS-PAGE does not require it.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-15-r05-b23',
    printed: 'W) POLYPHYLETIC',
    answerLetter: 'X',
    why: 'Humans and chimpanzees are each other’s closest living relatives and form a clade, which is a monophyletic group. A polyphyletic group lumps together lines without their common ancestor.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-15-r07-b05',
    printed: 'ALL',
    answer: '2',
    accept: ['TYPE I DIABETES', 'TYPE 1 DIABETES'],
    why: 'In autoimmunity the immune system attacks the body’s own tissues. In transplant rejection it attacks a donor’s, and hay fever is an allergy to pollen.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-16-r08-b10',
    printed: 'ALL (yes, ethylene really is a correct answer)',
    answer: '2 AND 3',
    accept: ['AUXINS AND GIBBERELLINS'],
    why: 'DOE’s key insists on ethylene, but ethylene generally makes stems shorter and thicker, and growers spray a chemical that releases it to keep cereals short. It lengthens stems only in special cases, such as flooded rice.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-17-r05-b16',
    printed: '1, 2, 3',
    answer: '2, 1, 3',
    accept: ['SULFUR, PHOSPHORUS, CHLORINE'],
    why: 'The measured values are 1,000 kJ/mol for sulfur, 1,012 for phosphorus and 1,251 for chlorine. Two of sulfur’s 3p electrons share an orbital, and their repulsion makes one easier to remove.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-17-r06-t12',
    printed: '26',
    answer: '21√3',
    why: 'The altitude is √(42² − 21²) = 21√3, which is about 36.4.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-17-r07-b11',
    printed: 'Z) AN OLIGOTROPHIC LAKE',
    answerLetter: 'W',
    why: 'By day, dense algae near the surface of a eutrophic lake make oxygen faster than it can escape, up to about twice saturation. An oligotrophic lake has few algae, so its oxygen stays close to balance with the air.',
    checked: '2026-12-24',
  },
  {
    id: 'doe-hs-17-r08-b12',
    printed: '1',
    answer: '2',
    why: 'When the photon hits a free electron, momentum has to be conserved too, so it needs four times the electron’s rest energy. DOE’s 1 is the threshold near a heavy nucleus.',
    checked: '2026-12-24',
  },
];

/** DOE writes its answers in capitals, without the reading guides, and leaves variables as they are ("ONE SUCH VALUE OF b"). */
const asAnswer = (choice: string) => choice.replace(/\s*\[[^\]]*\]/g, '').replace(/\p{L}{2,}/gu, (w) => w.toUpperCase()).trim();

/** Apply the corrected answers to one parsed round. Returns the ids they changed; throws if one no longer fits. */
export function applyDoeKeyCorrections(round: Round, corrections: DoeKeyCorrection[] = DOE_KEY_CORRECTIONS): string[] {
  const byId = new Map(corrections.map((c) => [c.id, c]));
  const applied: string[] = [];
  const fix = (q: Question) => {
    const c = byId.get(q.id);
    if (!c) return;
    const misfit = (why: string) => new Error(`Key correction for ${q.id} no longer fits: ${why}`);
    if (q.answerRaw !== c.printed) throw misfit(`DOE's answer line is "${q.answerRaw}", not "${c.printed}"`);
    const doe = answerLine({ ...q, accept: [], reject: [] });
    const changed = !!(c.answerLetter || c.answer);
    if (c.answerLetter) {
      const choice = q.choices?.[c.answerLetter];
      if (q.format !== 'multiple_choice' || !choice || c.answerLetter === q.answerLetter) throw misfit(`it gives ${c.answerLetter}, and DOE's answer is "${doe}"`);
      q.answerLetter = c.answerLetter;
      q.answer = asAnswer(choice);
    } else if (c.answer) {
      if (q.format !== 'short_answer') throw misfit('the question is multiple choice, and it gives no letter');
      q.answer = c.answer;
    }
    if (changed) {
      q.accept = c.accept ?? [];
      q.reject = c.reject ?? [];
      q.answerRaw = answerLine(q);
    }
    q.notes = [
      ...(q.notes ?? []).filter((n) => !changed || c.keepNotes?.includes(n)),
      changed ? `Corrected by Rebound after an AI check. DOE’s key says ${doe}. ${c.why}` : `An AI check found DOE’s answer doubtful. ${c.why}`,
    ];
    q.flags = [...(q.flags ?? []).filter((f) => f !== 'mc-answer-mismatch'), changed ? 'answer-corrected' : 'answer-doubtful'];
    applied.push(q.id);
  };
  for (const pair of round.pairs) {
    fix(pair.tossup);
    if (pair.bonus) fix(pair.bonus);
  }
  return applied;
}
